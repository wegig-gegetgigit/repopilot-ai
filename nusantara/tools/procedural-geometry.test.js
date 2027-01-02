import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  budgets,
  seedAt,
  selectNear,
  addProceduralTrees,
  riceBudgets,
  addProceduralRice,
  grassBudgets, addProceduralGrass,
} from "../procedural-geometry.js";

const t = (x, z, kind = "forest") => ({
  x,
  z,
  y: 300,
  h: 8,
  w: 3,
  kind,
  color: 0x547943,
});
test("world position seed is deterministic and varies by coordinate or salt", () => {
  assert.equal(seedAt(-4653, -17728, 7), seedAt(-4653, -17728, 7));
  assert.notEqual(seedAt(-4653, -17728, 7), seedAt(-4652, -17728, 7));
  assert.notEqual(seedAt(-4653, -17728, 7), seedAt(-4653, -17728, 8));
});
test("LOD selects closest finite trees in deterministic order and respects cap", () => {
  const trees = [t(30, 0), t(3, 0), t(-3, 0), t(0, 2), t(NaN, 1), t(500, 0)];
  const a = selectNear(trees, 0, 0, 24, 3),
    b = selectNear([...trees].reverse(), 0, 0, 24, 3);
  assert.deepEqual(a, b);
  assert.deepEqual(
    a.map((p) => [p.x, p.z]),
    [
      [0, 2],
      [-3, 0],
      [3, 0],
    ],
  );
});
test("geometry uses real volumetric indexed meshes and bounded instances in all profiles", () => {
  for (const budget of Object.values(budgets)) {
    const root = new T.Group(),
      trees = [t(-5, 0), t(12, 3, "scrub")];
    const stats = addProceduralTrees(root, trees, budget);
    assert.deepEqual(stats, {
      trees: 2,
      instances: 1 + budget.branches + 2 * budget.lobes,
      draws: 2,
    });
    assert.equal(root.children.length, 2);
    for (const m of root.children) {
      assert.ok(m.isInstancedMesh);
      assert.ok(m.geometry.attributes.position.count > 20);
      assert.ok(m.boundingSphere.radius > 0);
      assert.ok(m.instanceMatrix.array.every(Number.isFinite));
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(m.instanceColor.array.every(Number.isFinite));
      assert.equal(m.material.userData.local, true);
    }
    const next = new T.Group();
    addProceduralTrees(next, trees, budget);
    assert.deepEqual(
      root.children[1].instanceMatrix.array,
      next.children[1].instanceMatrix.array,
    );
  }
});
test("scrub does not allocate an unused stem draw; empty input is safe", () => {
  const root = new T.Group();
  assert.equal(addProceduralTrees(root, [], budgets.eco).draws, 0);
  assert.equal(
    addProceduralTrees(root, [t(0, 0, "scrub")], budgets.eco).draws,
    1,
  );
  assert.equal(root.children.length, 1);
});
test("rice blades are real 3D mesh, rooted at supplied ground and bounded by chosen inputs", () => {
  const root = new T.Group(),
    p = [{ x: 35, z: -50, y: 220, h: 1, color: 0x87aa43 }];
  assert.equal(addProceduralRice(root, [], { value: 0 }), null);
  const mesh = addProceduralRice(root, p, { value: 0 });
  assert.equal(mesh.count, 1);
  assert.equal(mesh.geometry.index.count, 17 * 5 * 6);
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  const m = new T.Matrix4();
  mesh.getMatrixAt(0, m);
  assert.ok(Math.abs(m.elements[13] - 219.94) < 1e-4);
  assert.ok(riceBudgets.eco.cap < riceBudgets.high.cap);
  assert.equal(mesh.castShadow, true);
  assert.equal(mesh.receiveShadow, true);
  assert.ok(mesh.customDepthMaterial);
  assert.equal(mesh.material.userData.local, true);
});

test("grass is genuinely instanced geometry, bounded by supplied locations and matching animated depth",()=>{
 const root=new T.Group(),breeze={value:0};
 const grass=addProceduralGrass(root,[{x:11,y:14,z:21},{x:13,y:15,z:23}],breeze);
 assert.equal(grass.count,2);assert.equal(grass.geometry.index.count,7*3*6);
 assert.ok(grass.castShadow&&grass.receiveShadow&&grass.customDepthMaterial);
 assert.equal(grass.material.userData.proceduralSurface,"grass");
 const a=new T.Matrix4();grass.getMatrixAt(0,a);assert.ok(Math.abs(a.elements[13]-13.965)<1e-5);
 assert.ok(grassBudgets.high.cap>grassBudgets.low.cap);
});
