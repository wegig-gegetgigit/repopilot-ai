import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { routes, lanePoint, reverse, delta } from "../mobility.js";
import { traffic } from "../traffic.js";
import { createReactions } from "../impact.js";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { nearest } from "../geography.js";

const link = (x, z, a, b, id = 1, oneway = "no", kind = "residential") => [
  x,
  z,
  a,
  b,
  "road",
  5,
  "",
  kind,
  "",
  { oneway },
  id,
];

test("one-way links, footpaths and forward junction preference", () => {
  const lines = [
    link(0, 0, 10, 0, 1, "yes"),
    link(10, 0, 10, -10, 2),
    link(10, 0, 15, 0),
    link(15, 0, 35, 0, 1, "no", "footway"),
    link(35, 0, 15, 0, 3, "-1"),
  ];
  const cars = routes(lines, false);
  assert.equal(cars.links.length, 6);
  const a = cars.links[0],
    b = cars.next(a);
  assert.equal(b.end.x, 15);
  assert.equal(cars.next(b).end.x, 35);
  assert.equal(cars.next(cars.next(b)), undefined);
  assert.equal(routes(lines, true).links.length, 10);
  assert.deepEqual(lanePoint(a, 0.5, 1), { x: 5, z: -1 });
  assert.deepEqual(lanePoint(reverse(a), 0.5, -1), lanePoint(a, 0.5, 1));
  assert.ok(Math.abs(delta(Math.PI - 0.1, -Math.PI + 0.1) - 0.2) < 1e-8);
});

test("motorbikes keep moving across consecutive segments and a map refresh without jumping", () => {
  const o = new Group();
  const map = {
    lines: Array.from({ length: 8 }, (_, i) =>
      link(430 + i * 15, 500, 445 + i * 15, 500, 1, "yes"),
    ),
    height: () => 0,
  };
  const world = {
    map,
    vehicles: [{ o, kind: "bike" }],
    walkers: [],
    blocked: () => false,
    playParked: () => false,
  };
  traffic(world);
  world.updateRoads(map, 460, 517, false);
  const player = { x: 460, y: 0, z: 517, yaw: 0 },
    impact = createReactions();
  let first, last;
  for (let frame = 0; frame < 180; frame++) {
    if (frame === 33) world.updateRoads(map, 492, 517, false);
    world.animate(0.04, 460, 517, impact, player, () =>
      assert.fail("unexpected hit"),
    );
    assert.ok(o.visible);
    if (last !== undefined) assert.ok(Math.abs(o.position.x - last) < 0.32);
    first ??= o.position.x;
    last = o.position.x;
  }
  assert.ok(last - first > 30);
  o.userData.claimed = true;
  world.animate(0.04, 460, 517, impact, player, () => {});
  assert.ok(!o.visible);
});
test("21 distinct district access points have playable road and terrain data", () => {
  const m = JSON.parse(readFileSync("public/map/index.json"));
  assert.equal(new Set(m.districts).size, 21);
  assert.ok(m.border.length);
  for (const name of m.districts) {
    const [x, z] = m.places[name];
    const tiles = m.tiles.filter(
      (t) => Math.abs(t.x - x) < 1360 && Math.abs(t.z - z) < 1360,
    );
    const lines = [];
    for (const tile of tiles) {
      const data = JSON.parse(
        gunzipSync(
          readFileSync("public/streets/" + tile.file.replace(".glb", ".bin")),
        ),
      );
      assert.equal(data.y.length, 81 * 81);
      lines.push(...data.lines);
    }
    const hit = nearest(x, z, lines);
    assert.ok(hit && hit.d < 180, name);
  }
});
