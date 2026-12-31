import { test } from "node:test";
import assert from "node:assert/strict";
import { contact, createReactions } from "../impact.js";
import { Group } from "three";

test("detect a crossing between frames but ignore side misses and teleports", () => {
  const a = { x: -1.1, z: 0 };
  assert.equal(contact(a, 1, 0, 0.09, 0.6).strength, 1);
  assert.equal(contact({ x: -1, z: 1 }, 1, 1, 0.09, 0.6), null);
  assert.equal(contact(a, 35, 0, 0.09, 0.6), null);
  assert.equal(contact(a, -1.4, 0, 0.05, 0.6), null);
});
for (const kind of ["walk", "bike", "van"]) {
  test(kind + " reacts once, pauses, then recovers", () => {
    const impact = createReactions(),
      object = new Group();
    let gestures = 0;
    const step = (x) => {
      object.position.set(0, 0, 0);
      object.rotation.set(0, 0, 0);
      impact.clock(object, 0.05);
      return impact.respond(
        object,
        kind,
        { x, z: 0.21, y: 0, ride: true },
        0.05,
        () => gestures++,
      );
    };
    assert.ok(!step(-2));
    assert.ok(step(-0.56));
    assert.ok(impact.tick(0.05) > 0);
    assert.ok(!step(-0.38));
    assert.ok(Math.abs(object.position.x) > 0);
    if (kind === "walk") assert.ok(gestures > 0);
    else assert.notEqual(object.rotation.z, 0);
    for (let i = 0; i < 43; i++) step(2.5);
    assert.equal(object.position.length(), 0);
    assert.equal(object.rotation.z, 0);
    impact.reset();
    assert.equal(impact.tick(0.01), 0);
  });
}
