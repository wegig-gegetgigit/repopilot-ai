import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  shadowBudget,
  snappedTarget,
  selectShadowActors,
  setShadowSurfaces,
  shadowSurface,
  createShadowMapper,
} from "../shadow-mapping.js";
const solar = { x: -36, y: 38, z: 27 };
test("all quality tiers keep a real map; pressure only reduces cadence and actor cap", () => {
  for (const profile of ["eco", "low", "balanced", "high"]) {
    const a = shadowBudget(profile),
      b = shadowBudget(profile, 1);
    assert.ok(a.size >= 512);
    assert.ok(b.interval > a.interval);
    assert.ok(b.actors <= a.actors);
    assert.ok(shadowBudget(profile, 0, true).extent >= 115);
  }
});
test("shadow center snaps to the light-space texel and preserves direction", () => {
  const p = { x: -4653.02, y: 310, z: -17728.09 },
    size = 1024,
    extent = 34;
  const { target, direction } = snappedTarget(p, solar, extent, size);
  const right = new T.Vector3(0, 1, 0).cross(direction).normalize();
  const up = new T.Vector3().crossVectors(direction, right).normalize(),
    step = (2 * extent) / size;
  for (const axis of [right, up]) {
    const n = target.dot(axis) / step;
    assert.ok(Math.abs(n - Math.round(n)) < 1e-7);
  }
  assert.ok(target.distanceTo(new T.Vector3(p.x, p.y, p.z)) < step);
  assert.ok(Math.abs(direction.length() - 1) < 1e-6);
});
test("opaque and cutout world surfaces participate; HUD/overlay/effects do not", () => {
  const root = new T.Group();
  const solid = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial());
  const cutout = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({ alphaTest: 0.5, transparent: true }),
  );
  const overlay = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
  );
  const emissive = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial());
  root.add(solid, cutout, overlay, emissive);
  setShadowSurfaces(root);
  for (const x of [solid, cutout]) assert.ok(x.castShadow && x.receiveShadow);
  assert.equal(overlay.castShadow, false);
  assert.equal(overlay.receiveShadow, false);
  assert.deepEqual(shadowSurface(emissive), { cast: true, receive: false });
  setShadowSurfaces(root, false, true);
  assert.equal(solid.castShadow, false);
  assert.equal(solid.receiveShadow, true);
});
test("actor shadows are bounded by visibility, distance, dedup and stable closest order", () => {
  const make = (x) => {
    const o = new T.Group();
    o.position.x = x;
    return o;
  };
  const a = make(2),
    b = make(4),
    c = make(12),
    d = make(1);
  d.visible = false;
  assert.deepEqual(
    selectShadowActors(
      [c, b, a, d, a],
      { x: 0, z: 0 },
      { actorRadius: 6, actors: 1 },
    ),
    [a],
  );
});
test("maps refresh for moving actors without travel and on force; day/night/inset state", () => {
  const gl = { shadowMap: {} },
    sun = new T.DirectionalLight(),
    spot = new T.SpotLight();
  const mapper = createShadowMapper(gl, sun, spot);
  const actor = new T.Group(),
    mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial());
  actor.add(mesh);
  mapper.configure("low");
  assert.equal(gl.shadowMap.enabled, true);
  assert.equal(gl.shadowMap.type, T.PCFShadowMap);
  assert.ok(mapper.update(0, { x: 0, y: 0, z: 0 }, solar, [actor]));
  assert.equal(sun.shadow.mapSize.x, 1024);
  assert.ok(mesh.castShadow && mesh.receiveShadow);
  assert.equal(spot.visible, false);
  assert.equal(mapper.update(10, { x: 0, y: 0, z: 0 }, solar, [actor]), false);
  actor.position.x = 1;
  assert.equal(mapper.update(136, { x: 0, y: 0, z: 0 }, solar, [actor]), true);
  assert.equal(
    mapper.update(137, { x: 0, y: 0, z: 0 }, solar, [actor], true, false, true),
    true,
  );
  assert.equal(spot.visible, true);
  actor.position.x = 100;
  mapper.update(300, { x: 0, y: 0, z: 0 }, solar, [actor]);
  assert.equal(mesh.castShadow, false);
  assert.equal(mesh.receiveShadow, true);
  mapper.configure("eco", true);
  assert.ok(
    mapper.update(301, { x: 0, y: 0, z: 0 }, solar, [actor], true, true),
  );
  assert.equal(sun.shadow.mapSize.x, 512);
  assert.ok(sun.shadow.camera.right >= 115);
});

test("near-equal actor ranks do not flap at the shadow budget boundary", () => {
  const a = new T.Group(), b = new T.Group();
  a.position.x = 10; b.position.x = 9.5;
  const budget = { actorRadius: 12, actors: 1 };
  assert.deepEqual(selectShadowActors([a,b], {x:0,z:0}, budget, o=>o===a), [a]);
  b.position.x = 5;
  assert.deepEqual(selectShadowActors([a,b], {x:0,z:0}, budget, o=>o===a), [b]);
});
test("cached spotlight uses the same pose as its depth map", () => {
  const sun = new T.DirectionalLight(), spot = new T.SpotLight();
  const mapper = createShadowMapper({ shadowMap: {} }, sun, spot);
  mapper.configure("low");
  const p = new T.Vector3(0,0,0);
  const first = new T.Vector3(5,8,5), second = new T.Vector3(7,8,7);
  assert.ok(mapper.update(0,p,solar,[],true,false,true,first));
  assert.ok(spot.position.equals(first));
  assert.equal(mapper.update(10,p,solar,[],false,false,true,second),false);
  assert.ok(spot.position.equals(first));
  assert.ok(mapper.update(60,p,solar,[],false,false,true,second));
  assert.ok(spot.position.equals(second));
  assert.equal(spot.target.position.y,0);
});
