import test from "node:test";
import assert from "node:assert/strict";
import { palettes, visualMode, fogDensity, nearestLamp } from "../atmosphere.js";

test("golden hour stays compatible with existing day/night mission states", () => {
  assert.equal(visualMode(false), "day");
  assert.equal(visualMode(true), "night");
  assert.equal(visualMode(false, true), "golden");
  assert.equal(visualMode(true, true), "night");
  assert.equal(palettes.golden.label, "Sore");
  assert.ok(palettes.golden.solar.y < palettes.day.solar.y);
  for (const { solar } of Object.values(palettes)) {
    assert.ok(Math.abs(solar.projectionX + solar.x / solar.y) < 0.01);
    assert.ok(Math.abs(solar.projectionZ + solar.z / solar.y) < 0.01);
  }
});

test("day and night retain previous fog settings across geometric views", () => {
  assert.equal(fogDensity("day", false), 0.0038);
  assert.equal(fogDensity("night", false), 0.011);
  assert.equal(fogDensity("day", true, true, true, true), 0.0024);
  assert.equal(fogDensity("day", true, true, false, false), 0.0055);
  assert.equal(fogDensity("day", true, false, false, true), 0.0082);
  assert.equal(fogDensity("day", true), 0.0054);
  assert.equal(fogDensity("night", true, true), 0.006);
  assert.equal(fogDensity("night", true), 0.019);
  assert.ok(fogDensity("golden", true, false, false, true) > fogDensity("golden", true));
});

test("nearest light selection matches a stable distance sort without mutating input", () => {
  const p = { x: 20, y: 4, z: -5 };
  const lamps = [
    { x: 30, y: 4, z: -5 }, { x: 21, y: 4, z: -5 },
    { x: 19, y: 4, z: -5 }, { x: 20, y: 7, z: -5 },
  ];
  const distance = (a) => (a.x-p.x)**2 + (a.y-p.y)**2 + (a.z-p.z)**2;
  const before = [...lamps];
  assert.equal(nearestLamp(lamps,p), [...lamps].sort((a,b)=>distance(a)-distance(b))[0]);
  assert.deepEqual(lamps, before);
  assert.equal(nearestLamp([], p), undefined);
});

test("nearest lamp retains the previous lamp near the boundary", () => {
  const a={x:0,y:5,z:0}, b={x:10,y:5,z:0}, lamps=[a,b];
  assert.equal(nearestLamp(lamps,{x:5.2,y:0,z:0},a),a);
  assert.equal(nearestLamp(lamps,{x:9,y:0,z:0},a),b);
  assert.equal(nearestLamp([b],{x:0,y:0,z:0},a),b);
});
