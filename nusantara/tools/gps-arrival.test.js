import test from "node:test";
import assert from "node:assert/strict";
import { advance, roadNetwork } from "../gps.js";

test("a snapped single-point route measures distance without forcing reroute", () => {
  const point = { x: 150, z: 20, remaining: 0 }, path = [point];
  assert.equal(advance(path, { x: 150, z: 20 }), 0);
  assert.equal(advance(path, { x: 170, z: 20 }), 20);
  assert.equal(advance(path, { x: 190, z: 20 }), 40);
  assert.deepEqual(path, [point]);
});

test("an unavailable route still reports no route proximity", () => {
  assert.equal(advance([], { x: 0, z: 0 }), Infinity);
});

test("identical directed-road snap resolves to one point", () => {
  const route = roadNetwork(Int32Array.from([
    2, 1, 0, 0, 1000, 0, 0, 1, 1, 1, 100,
  ]).buffer);
  const path = route({ x: 25, z: 0 }, { x: 25, z: 40 });
  assert.equal(path.length, 1);
  assert.equal(advance(path, { x: 25, z: 0 }), 0);
});
