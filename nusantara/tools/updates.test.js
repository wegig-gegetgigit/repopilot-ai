import test from "node:test";
import assert from "node:assert/strict";
import { roadNetwork, advance } from "../gps.js";
import { strikes, inReach } from "../encounters.js";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

test("Directed GPS follows a block instead of driving against traffic", () => {
  const find = roadNetwork(
    Int32Array.from([
      4, 4, 0, 0, 100, 0, 100, 100, 0, 100, 0, 1, 2, 3, 4, 1, 100, 2, 100, 3,
      100, 0, 100,
    ]).buffer,
  );
  const start = { x: 3, z: 0 },
    end = { x: 8, z: 0 };
  assert.equal(find(start, end)[0].remaining, 5);
  const reverse = find(end, start);
  assert.equal(reverse[0].remaining, 35);
  assert.deepEqual(
    reverse.slice(1, -1).map(({ x, z }) => [x, z]),
    [
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  );
  assert.deepEqual(find({ x: 600, z: 0 }, end), []);
  advance(reverse, { x: 9.9, z: 4 });
  assert.equal(reverse[0].remaining, 29);
});
test("Routes connect Magelang to Artos, Sultan Agung and Jogja", () => {
  const bytes = gunzipSync(readFileSync("public/streets/network.bin"));
  const find = roadNetwork(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  );
  for (const [x, z] of [
    [678, 2961],
    [-1870.9, 2737.45],
    [16246, 35315],
  ]) {
    const path = find({ x: -30, z: 52 }, { x, z });
    assert.ok(path.length > 30);
    assert.ok(path[0].remaining > Math.hypot(x, z) - 100);
    assert.ok(Math.hypot(path.at(-1).x - x, path.at(-1).z - z) < 12);
    assert.equal(path.at(-1).remaining, 0);
  }
});
test("Jabs alternate, hit once after wind-up, and respect cooldown", () => {
  const fists = strikes();
  assert.ok(fists.begin());
  const arm = fists.arm;
  assert.equal(fists.step(0.09), false);
  assert.equal(fists.step(0.07), true);
  assert.ok(fists.weight > 0.95);
  assert.equal(fists.step(0.07), false);
  assert.equal(fists.begin(), false);
  fists.step(0.28);
  assert.ok(fists.begin());
  assert.equal(fists.arm, -arm);
  fists.reset();
  assert.equal(fists.step(0.19), false);
});
test("Walls, facing, reach, and stairs constrain contact", () => {
  const p = { x: 0, y: 1, z: 2, yaw: 0 };
  const clear = (q) => inReach(p, q, () => true);
  assert.ok(clear({ x: 0.2, y: 1, z: 1 }));
  assert.ok(!inReach(p, { x: 0.2, y: 1, z: 1 }, () => false));
  assert.ok(!clear({ x: 0, y: 1, z: 3 }));
  assert.ok(!clear({ x: 0, y: 1, z: 0 }));
  assert.ok(!clear({ x: 0, y: 2, z: 1 }));
});
test("Both rice destinations belong to mapped rice growing areas", () => {
  const evidence = JSON.parse(readFileSync("rice.json"));
  for (const [tile, id] of [
    ["-4_6", 1313936349],
    ["6_13", 1513579528],
  ]) {
    const data = JSON.parse(
      gunzipSync(readFileSync("public/streets/" + tile + ".bin")),
    );
    assert.ok(data.areas.some(([i, k]) => id === i && k === "farmland"));
    assert.equal(evidence[id][0], "crop");
  }
});
