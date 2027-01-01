import assert from "node:assert/strict";
import test from "node:test";
import { automaticProfile, pixelRatio, profiles } from "../performance.js";
import { career, journeyScore } from "../career.js";
import { ojek, pickup, destination, point } from "../ojek.js";
import { Scene } from "three";

test("automatic profile is conservative on mobile", () => {
  assert.equal(automaticProfile({ memory: 2, cores: 8, touch: false }), "eco");
  assert.equal(automaticProfile({ cores: 8, touch: true }), "eco");
  assert.equal(automaticProfile({ memory: 8, cores: 8, touch: true }), "low");
  assert.equal(
    automaticProfile({ memory: 8, cores: 8, touch: false }),
    "balanced",
  );
  assert.equal(automaticProfile({ memory: 8, cores: 4, touch: false }), "low");
  assert.equal(automaticProfile({ cores: 8, touch: false }), "balanced");
  assert.equal(
    automaticProfile({ memory: 16, cores: 8, touch: false }),
    "high",
  );
});
test("canvas stays within budget at dense resolutions", () => {
  for (const [name, p] of Object.entries(profiles)) {
    const n = pixelRatio(name, 3840, 2160, 3, 1);
    assert.ok(n * n * 3840 * 2160 <= p.pixels + 1);
    assert.equal(pixelRatio(name, 3840, 2160, 3, 0), n * p.minScale);
  }
});
test("career preserves balance, fastest time and unique activities locally", () => {
  let data = "bad JSON";
  const store = { getItem: () => data, setItem: (k, v) => (data = v) };
  const c = career(store);
  assert.equal(c.cash, 20000);
  c.balance(500);
  c.reward({ kind: "ojek", pay: 32000 });
  c.visit("Grabag");
  c.visit("Grabag");
  for (const time of [1, 7.8, 3]) c.reward({ kind: "sprint", time, pay: 10 });
  const loaded = career(store);
  assert.equal(loaded.districts, 1);
  assert.equal(loaded.cash, 32530);
  assert.equal(loaded.cleared, 2);
  assert.equal(loaded.best, 142);
  assert.equal(loaded.completed.sprint, 3);
  loaded.reset();
  assert.equal(career(store).cash, 20000);
  assert.equal(career(store).cleared, 0);
  assert.equal(career(store).districts, 0);
});
test("storage unavailable still allows play", () => {
  const c = career();
  c.reward({ kind: "ojek", pay: 32000 });
  assert.equal(c.cash, 52000);
  assert.equal(c.persistent, false);
});
test("ride requires stops, runs both animations, and resets on cancel", () => {
  const passenger = ojek({ body: new Scene(), pose() {} });
  const tick = (pos, speed = 0) =>
    passenger.update({
      ...pos,
      speed,
      ground: 0,
      angle: 0,
      lean: 0,
      map: { height: () => 0 },
      clock: 1,
      dt: 0.04,
    });
  assert.equal(tick(point(37, 1.1)).line.includes("Rem"), false);
  tick(pickup, 8);
  assert.equal(passenger.boarding, false);
  tick(pickup);
  assert.equal(passenger.boarding, true);
  let result;
  for (let i = 0; i < 30; i++) result = tick(pickup);
  assert.equal(result.depart, true);
  assert.equal(tick(destination, 10).done, undefined);
  tick(destination);
  assert.equal(passenger.boarding, true);
  for (let i = 0; i < 29; i++) result = tick(destination);
  assert.equal(result.done, true);
  passenger.reset();
  assert.equal(tick(destination).target, pickup);
});

test("explorer level uses saved job counts and unique district visits", () => {
  const c = career(null);
  assert.deepEqual(journeyScore(c), { level: 1, points: 1 });
  c.visit("Salam");
  c.visit("Salam");
  c.reward({ kind: "market", pay: 26000 });
  c.reward({ kind: "market", pay: 26000 });
  assert.deepEqual(journeyScore(c), { level: 1, points: 4 });
  c.reward({ kind: "cargo", pay: 85000 });
  assert.deepEqual(journeyScore(c), { level: 2, points: 0 });
  c.reset();
  assert.deepEqual(journeyScore(c), { level: 1, points: 1 });
});

test("photo passport upgrades earlier saves and awards XP once per real stop", () => {
  let data = JSON.stringify({
    cash: 41000,
    completed: { market: 1 },
    visited: ["Salam"],
  });
  const store = { getItem: () => data, setItem: (k, v) => (data = v) };
  const c = career(store);
  assert.equal(c.stamps, 0);
  assert.equal(c.stamp("not a stop"), false);
  assert.equal(c.stamp("Tugu Jogja"), true);
  assert.equal(c.stamp("Tugu Jogja"), false);
  assert.equal(c.stamp("Pecinan"), true);
  const loaded = career(store);
  assert.equal(loaded.stamps, 2);
  assert.ok(loaded.stamped("Tugu Jogja"));
  assert.equal(loaded.cash, 41000);
  assert.deepEqual(journeyScore(loaded), { level: 2, points: 0 });
  loaded.reset();
  assert.equal(career(store).stamps, 0);
});
