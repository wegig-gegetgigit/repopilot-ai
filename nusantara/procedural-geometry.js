// Runtime-only vegetation geometry. Real-world placements are supplied by the
// map; only the tree shapes are procedural. No extra colliders or invented roads.
import * as T from "three";
import { applyProceduralSurface } from "./procedural-texture.js";

export const budgets = Object.freeze({
  eco: { radius: 28, grove: 16, street: 14, lobes: 4, branches: 3, detail: 2 },
  low: { radius: 50, grove: 40, street: 32, lobes: 6, branches: 5, detail: 3 },
  balanced: { radius: 72, grove: 65, street: 45, lobes: 8, branches: 6, detail: 4 },
  high: { radius: 100, grove: 96, street: 60, lobes: 10, branches: 8, detail: 5 },
});

// Integer hash avoids a dependency on generation order or Math.random.
export function seedAt(x, z, salt = 0) {
  let a =
    Math.imul(Math.round(x * 100), 0x45d9f3b) ^
    Math.imul(Math.round(z * 100), 0x119de1f3) ^
    salt;
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d);
  a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
}

// Selection is bounded, stable under input ordering, and independent of the
// collision/land-use pass. Distant objects continue to use their old cards.
export function selectNear(trees, x, z, radius, cap) {
  return trees
    .filter(
      (t) =>
        [t.x, t.z, t.y, t.h, t.w].every(Number.isFinite) && t.h > 0 && t.w > 0,
    )
    .map((t) => ({ t, d: Math.hypot(t.x - x, t.z - z) }))
    .filter(({ d }) => d <= radius)
    .sort((a, b) => a.d - b.d || a.t.x - b.t.x || a.t.z - b.t.z)
    .slice(0, cap)
    .map(({ t }) => t);
}

function canopyGeometry(detail) {
  const g = new T.IcosahedronGeometry(1, detail);
  const colors = [];
  const p = g.attributes.position;
  // Distort by position rather than vertex index so shared edges stay closed.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r =
      0.88 +
      0.12 * seedAt(x + 2 * y, z + 3 * y, 91) +
      0.12 * Math.sin(8 * x + 3 * z) * Math.cos(7 * y - 2 * z);
    p.setXYZ(i, x * r, y * r, z * r);
    const shade = 0.67 + 0.24 * seedAt(x + z, y, 97) + (0.16 * (y + 1)) / 2;
    colors.push(shade, shade * (0.96 + 0.08 * seedAt(z, x, 81)), shade * 0.92);
  }
  p.needsUpdate = true;
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  // Closed crowns with smoother outward normals; actual displaced geometry remains.
  const normals=g.attributes.normal;
  for(let i=0;i<p.count;i++){
    const v=new T.Vector3(p.getX(i),p.getY(i),p.getZ(i)).normalize();
    const n=new T.Vector3(normals.getX(i),normals.getY(i),normals.getZ(i)).lerp(v,.72).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  }
  normals.needsUpdate=true;
  g.computeBoundingSphere();
  return g;
}

export function addProceduralTrees(root, trees, budget, shadow = false) {
  if (!trees.length) return { trees: 0, instances: 0, draws: 0 };
  const trunkGeo = new T.CylinderGeometry(0.43, 1, 1, budget.detail + 7, 2);
  const crownGeo = canopyGeometry(budget.detail);
  const makeMat = (canopy = false) => {
    const m = new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      vertexColors: canopy,
    });
    m.userData.local = true; // streetWorld.dispose owns these chunk resources
    return applyProceduralSurface(m, canopy ? "foliage" : "bark", true);
  };
  const b = budget.lobes;
  const stems = new T.InstancedMesh(trunkGeo, makeMat(), trees.length * (1+budget.branches));
  const crowns = new T.InstancedMesh(crownGeo, makeMat(true), trees.length * b);
  stems.name = "procedural-tree-stems";
  crowns.name = "procedural-tree-canopies";
  const tmp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3();
  let stem = 0,
    crown = 0;
  function branch(a, end, r, tone) {
    dir.subVectors(end, a);
    tmp.position.copy(a).addScaledVector(dir, 0.5);
    tmp.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    tmp.scale.set(r, dir.length(), r);
    tmp.updateMatrix();
    stems.setMatrixAt(stem, tmp.matrix);
    stems.setColorAt(stem++, tone);
  }
  for (const t of trees) {
    const { x, z, y, h, w } = t;
    const n = seedAt(x, z, 7),
      angle = n * Math.PI * 2;
    const color = new T.Color(t.color ?? 0x4f743f);
    const bark = new T.Color(0x68513a).multiplyScalar(0.77 + 0.44 * n);
    const scrub = t.kind === "scrub";
    const trunkRadius = Math.max(0.06, Math.min(0.34, h * 0.037));
    if (!scrub) {
      const base = new T.Vector3(x, y - 0.16, z);
      const head = new T.Vector3(
        x + Math.sin(angle) * h * 0.065,
        y + h * 0.78,
        z + Math.cos(angle) * h * 0.065,
      );
      branch(base, head, trunkRadius, bark);
      for (let j = 0; j < budget.branches; j++) {
        const a = angle + j * 2.399963 + 0.65;
        const n=seedAt(x,z,200+j);
        branch(
          new T.Vector3(x, y + h * (.30+.28*n), z),
          new T.Vector3(
            x + Math.cos(a) * w * 0.64,
            y + h * (0.63 + .17*n),
            z + Math.sin(a) * w * 0.64,
          ),
          trunkRadius * (.30 + .25*n),
          bark,
        );
      }
    }
    for (let j = 0; j < b; j++) {
      const k = seedAt(x, z, 41 + j),
        a = angle + j * 2.399963;
      const d = j === 0 ? 0 : w * (0.37 + 0.24 * k);
      tmp.position.set(
        x + Math.cos(a) * d,
        y + h * (j === 0 ? 0.87 : 0.68 + 0.14 * k),
        z + Math.sin(a) * d,
      );
      tmp.rotation.set(0, a, 0);
      tmp.scale.set(
        w * (0.61 + 0.17 * k),
        h * (scrub ? 0.4 : 0.29 + 0.07 * k),
        w * (0.59 + 0.18 * seedAt(x, z, 72 + j)),
      );
      tmp.updateMatrix();
      crowns.setMatrixAt(crown, tmp.matrix);
      crowns.setColorAt(crown++, color.clone().multiplyScalar(0.72 + 0.55 * k));
    }
  }
  stems.count = stem;
  crowns.count = crown;
  for (const mesh of [stems, crowns]) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    mesh.computeBoundingSphere();
  }
  if (stem) root.add(stems);
  else {
    stems.dispose();
    trunkGeo.dispose();
    stems.material.dispose();
  }
  root.add(crowns);
  return { trees: trees.length, instances: stem + crown, draws: stem ? 2 : 1 };
}

// Each rice clump contains curved, tapered ribbons rising from the same root.
// Instancing keeps actual close-range blades in one draw call, rather than a
// textured rectangle. Plants are cosmetic; never create collision obstacles.
export const riceBudgets = Object.freeze({
  eco: { radius: 16, cap: 220 },
  low: { radius: 26, cap: 440 },
  balanced: { radius: 33, cap: 700 },
  high: { radius: 44, cap: 1100 },
});
export function addProceduralRice(root, plants, breeze) {
  if (!plants.length) return null;
  const vertices = [],
    indices = [];
  for (let k = 0; k < 17; k++) {
    const a = k * 2.399963,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const len = 0.66 + 0.32 * seedAt(k, 1, 9),
      bend = 0.2 + 0.52 * seedAt(k, 2, 9);
    const start = vertices.length / 3;
    for (let j = 0; j <= 5; j++) {
      const t = j / 5,
        tip = Math.max(0.001, 0.029 * Math.sin(Math.PI * (0.2 + 0.8 * t)));
      const px = dx * bend * t * t,
        pz = dz * bend * t * t,
        py = len * (t - 0.21 * t * t * t);
      vertices.push(
        px - dz * tip,
        py,
        pz + dx * tip,
        px + dz * tip,
        py,
        pz - dx * tip,
      );
      if (j < 5) {
        const i = start + j * 2;
        indices.push(i, i + 1, i + 3, i, i + 3, i + 2);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m = new T.MeshLambertMaterial({
    color: 0xffffff,
    side: T.DoubleSide,
    userData: { local: true },
  });
  const windShader = (s) => {
    s.uniforms.windTime = breeze;
    s.vertexShader =
      "uniform float windTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.x += position.y*position.y*.085*sin(windTime*3.0+instanceMatrix[3].x*.9+instanceMatrix[3].z*.6);",
      );
  };
  m.onBeforeCompile = windShader;
  applyProceduralSurface(m,"rice");
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  depth.onBeforeCompile = windShader;
  const mesh = new T.InstancedMesh(g, m, plants.length),
    tmp = new T.Object3D();
  mesh.name = "procedural-rice-blades";
  for (let i = 0; i < plants.length; i++) {
    const p = plants[i],
      n = seedAt(p.x, p.z, 12);
    tmp.position.set(p.x, p.y - 0.06, p.z);
    tmp.rotation.set(0, n * Math.PI * 2, 0);
    tmp.scale.set(0.74 + 0.3 * n, p.h, 0.74 + 0.3 * n);
    tmp.updateMatrix();
    mesh.setMatrixAt(i, tmp.matrix);
    mesh.setColorAt(i, new T.Color(p.color).multiplyScalar(0.86 + 0.24 * n));
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  return mesh;
}

// Sparse 3D tufts are only placed on verified mapped green surfaces, never
// on roads, water, buildings, or rice. One instanced draw per neighbourhood.
export const grassBudgets = Object.freeze({
  eco: { radius: 14, cap: 220 }, low: { radius: 22, cap: 520 },
  balanced: { radius: 31, cap: 900 }, high: { radius: 40, cap: 1500 },
});
export function addProceduralGrass(root, plants, breeze) {
  if(!plants.length)return null;
  const p=[],indices=[];
  for(let k=0;k<7;k++){
    const a=k*2.399963,dx=Math.cos(a),dz=Math.sin(a),h=.24+.46*seedAt(k,4,12);
    const start=p.length/3;
    for(let i=0;i<=3;i++){
      const t=i/3, w=Math.max(.002,.036*(1-t)), bend=.19*t*t;
      p.push(dx*bend-dz*w,h*t,dz*bend+dx*w, dx*bend+dz*w,h*t,dz*bend-dx*w);
      if(i<3){const j=start+i*2;indices.push(j,j+1,j+3,j,j+3,j+2);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(p,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const mat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,userData:{local:true}});
  const wind=s=>{
    s.uniforms.windTime=breeze;
    s.vertexShader="uniform float windTime;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed.x+=position.y*position.y*.065*sin(windTime*2.4+instanceMatrix[3].x+instanceMatrix[3].z*.45);");
  };
  mat.onBeforeCompile=wind;applyProceduralSurface(mat,"grass");
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  depth.onBeforeCompile=wind;
  const mesh=new T.InstancedMesh(g,mat,plants.length),tmp=new T.Object3D();
  mesh.name="procedural-grass-tufts";
  plants.forEach((p,i)=>{
    const n=seedAt(p.x,p.z,431);
    tmp.position.set(p.x,p.y-.035,p.z);
    tmp.rotation.set(0,n*Math.PI*2,0);
    tmp.scale.set(.65+.45*n,.38+.62*n,.65+.45*n);tmp.updateMatrix();
    mesh.setMatrixAt(i,tmp.matrix);
    mesh.setColorAt(i,new T.Color(p.color??0x79964b).multiplyScalar(.78+.28*n));
  });
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=depth;
  root.add(mesh);return mesh;
}
