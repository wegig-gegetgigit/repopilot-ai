import { test } from "node:test";
import assert from "node:assert/strict";
import { collisionGrid, occupied, sweep, touches } from "../collision.js";

test("vehicle nose stops before a narrow fence, even after a long frame", () => {
  const grid = collisionGrid();
  grid.line(-10, -8, 10, -8, 0.025);
  for (const [kind, minimum] of [
    ["bike", 1],
    ["van", 2.1],
  ]) {
    const move = sweep(0, -3, 0, 0, -11, 0, kind, grid.blocked);
    assert.ok(move.stopped);
    assert.ok(move.z + 8 >= minimum && move.z + 8 < minimum + 0.2);
    assert.ok(!occupied(move.x, move.z, move.angle, kind, grid.blocked));
  }
});
test("wall slide retains tangential travel across negative grid boundaries", () => {
  const grid = collisionGrid();
  grid.building([
    [-8, 1],
    [-8, -13],
    [-6, -13],
    [-6, 1],
  ]);
  assert.ok(grid.blocked(-7, -8));
  assert.ok(grid.blocked(-8.28, -8));
  assert.ok(!grid.blocked(-8.4, -8));
  const move = sweep(-9, 0, 0, 3, -10, 0, null, grid.blocked);
  assert.ok(move.x < -8.28 && move.x > -8.5);
  assert.ok(Math.abs(move.z + 10) < 1e-6);
});
test("rear corners and turning body respect posts", () => {
  const grid = collisionGrid();
  grid.post(1.8, 0, 0.1);
  assert.ok(!occupied(0, 0, 0, "van", grid.blocked));
  const move = sweep(0, 0, 0, 0, 0, -Math.PI, "van", grid.blocked);
  assert.ok(move.angle < 0 && move.angle > -Math.PI / 2);
  assert.ok(!occupied(0, 0, move.angle, "van", grid.blocked));
  assert.ok(occupied(0, 0, -Math.PI / 2, "van", grid.blocked));
});
test("traffic checks the entire side of an angled player vehicle", () => {
  const obj = { position: { x: 1.8, z: 0 }, rotation: { y: 0 } };
  const hit = (x, z, r) => touches(obj, "bike", x, z, r);
  assert.ok(!hit(0, 0, 0.94));
  assert.ok(occupied(0, 0, Math.PI / 2, "van", hit));
  assert.ok(!occupied(0, 0, 0, "van", hit));
});
