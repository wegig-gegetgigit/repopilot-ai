import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { shops, shrineId, viewpoints } from "../downtown.js";
import { collisionGrid } from "../collision.js";
const { buildings } = JSON.parse(
  gunzipSync(
    readFileSync(new URL("../public/streets/0_0.bin", import.meta.url)),
  ),
);
const rings = new Map(buildings.map((b) => [b[5], b[3]]));
test("custom facades still match real edges in central Magelang", () => {
  assert.ok(rings.has(shrineId));
  assert.equal(shops.size, 13);
  const slots = new Set();
  for (const [id, [edge, slot]] of shops) {
    const ring = rings.get(id);
    assert.ok(ring?.[edge], "missing edge on " + id);
    const [x, z] = ring[edge],
      [a, b] = ring[(edge + 1) % ring.length];
    assert.ok(Math.hypot(x - a, z - b) > 1, "degenerate facade " + id);
    slots.add(slot);
  }
  assert.deepEqual(slots, new Set(Array.from({ length: 13 }, (_, i) => i)));
});
test("all five city shortcuts put the player clear of building walls", () => {
  const grid = collisionGrid();
  for (const b of buildings) grid.building(b[3]);
  assert.equal(new Set(viewpoints.map((v) => v.name)).size, 5);
  for (const v of viewpoints) {
    assert.equal(grid.blocked(v.x, v.z, 0.35), false, v.name);
    assert.ok(Number.isFinite(v.yaw) && v.tilt <= 0.56);
  }
});
