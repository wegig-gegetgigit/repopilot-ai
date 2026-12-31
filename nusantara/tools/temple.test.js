import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { BASE, BX, BZ, deck, solid, prepareSite } from "../borobudur.js";

test("Atlas and playable temple share one centre and the site blends into terrain", () => {
  const manifest = JSON.parse(readFileSync("public/map/index.json"));
  assert.deepEqual(manifest.places.Borobudur, [BX, BZ]);
  assert.ok(
    manifest.tiles.some(
      (t) => Math.abs(t.x - BX) < 1000 && Math.abs(t.z - BZ) < 1000,
    ),
  );
  const map = {
    height: () => 240,
    buildings: [],
    lines: [],
    objects: [],
    spots: [],
  };
  assert.equal(prepareSite(map, BX, BZ, 176), true);
  assert.equal(map.height(BX + 60, BZ), BASE);
  assert.equal(map.height(BX, BZ + 124), 240);
});
test("Four stairways reach the upper terrace without a blocked step", () => {
  for (const [dx, dz] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    let h = 0;
    for (let d = 73; d > 6; d -= 0.25) {
      const x = BX + d * dx,
        z = BZ + d * dz;
      assert.ok(!solid(x, z));
      const y = deck(x, z);
      assert.ok(y >= h && y - h < 0.6);
      h = y;
    }
    assert.ok(Math.abs(h - 22.5) < 1e-8);
  }
  assert.ok(solid(BX, BZ));
});
test("Each ring blocks entry to the stupas and leaves paths between them", () => {
  for (const [r, n] of [
    [26, 32],
    [20, 24],
    [14, 16],
  ]) {
    for (let j = 0; j < n; j++) {
      const hit = (t) => solid(BX + r * Math.sin(t), BZ + r * Math.cos(t));
      assert.ok(hit(((j + 0.5) * Math.PI * 2) / n));
      assert.ok(!hit((j * Math.PI * 2) / n));
    }
  }
});
