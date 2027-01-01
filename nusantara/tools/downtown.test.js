import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { shops, shrineId, viewpoints, corridor } from "../downtown.js";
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

test("views on the route to Jogja and their cameras are clear of mapped buildings", () => {
  assert.equal(new Set(corridor.map((p) => p.name)).size, 8);
  for (const { name, x, z, yaw } of corridor) {
    const tile = Math.round(x / 2000) + "_" + Math.round(z / 2000);
    const data = JSON.parse(
      gunzipSync(
        readFileSync(
          new URL("../public/streets/" + tile + ".bin", import.meta.url),
        ),
      ),
    );
    const grid = collisionGrid();
    for (const b of data.buildings) grid.building(b[3]);
    for (let l = 0; l <= 3.64; l += 0.2)
      assert.equal(
        grid.blocked(
          x + l * Math.sin(yaw),
          z + l * Math.cos(yaw),
          l ? 0.13 : 0.35,
        ),
        false,
        name + " at " + l,
      );
  }
});
test("Tugu approach faces the recorded monument inside the traffic circle", () => {
  const places = JSON.parse(
    gunzipSync(
      readFileSync(new URL("../public/streets/places.bin", import.meta.url)),
    ),
  );
  const target = places.find((p) => p.name === "Tugu Pal Putih Yogyakarta");
  const { x, z, yaw } = corridor.find((p) => p.name === "Tugu Jogja");
  const dx = target.x - x,
    dz = target.z - z,
    d = Math.hypot(dx, dz);
  assert.ok(d > 18 && d < 35);
  assert.ok((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d > 0.99);
});

test("a photo is stamped only within 12 metres of a known stop", async () => {
  const { photoStops, photoStop } = await import("../downtown.js");
  assert.equal(photoStops.length, 13);
  for (const p of photoStops) assert.equal(photoStop(p.x, p.z), p);
  const p = photoStops.find((v) => v.name === "Tugu Jogja");
  assert.equal(photoStop(p.x + 12, p.z), p);
  assert.equal(photoStop(p.x + 12.1, p.z), null);
});
