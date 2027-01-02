import * as T from "three";
import { applyProceduralSurface } from "./procedural-texture.js";
import {
  addProceduralTrees,
  addProceduralRice,
  addProceduralGrass, grassBudgets, seedAt,
  budgets,
} from "./procedural-geometry.js";
import { breeze } from "./paddy.js";
import { group, bake, box, part, ball, cyl, rod, rnd, paint } from "./kit.js";
import { scooter, person, angkot } from "./people.js";
const iron = 0x323537,
  plaster = 0xf9edcf,
  red = 0xd52e23,
  wood = 0x6a4429,
  white = 0xf7f4e8;
export const bend = (z) =>
  z < -50 && z > -210 ? 12 * Math.sin(((z + 50) * Math.PI) / 80) ** 2 : 0;
export const slope = (z) => Math.atan((bend(z + 0.1) - bend(z - 0.1)) * 5);
export const pavement = (x, z) =>
  Math.abs(x) > 4 && Math.abs(x) < 9.4 && (z > -50 || z < -210) ? 0.115 : 0;
export function buildWorld(scene, profile = "low") {
  const visualBudget = budgets[profile] || budgets.low;
  const vegetation = new WeakMap(),
    paddies = new WeakMap(), grasses = new WeakMap();
  const walls = [],
    chunks = [],
    nightFx = group(scene),
    traffic = [],
    lamps = [];
  const block = (x, z, w, d) => walls.push([x, z, w * 0.5, d * 0.5]);
  function chunk(o, start, end) {
    bake(o);
    for (const m of o.children) {
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++)
        pos.setX(i, pos.getX(i) + bend(pos.getZ(i)));
      pos.needsUpdate=true;
      m.geometry.computeVertexNormals();
      m.geometry.computeBoundingSphere();
    }
    addProceduralTrees(o, vegetation.get(o) || [], visualBudget, true);
    addProceduralRice(o, paddies.get(o) || [], breeze);
    addProceduralGrass(o,(grasses.get(o)||[]).slice(0,(grassBudgets[profile]||grassBudgets.low).cap),breeze);
    chunks.push({ o, start, end });
  }
  function tree(p, x, z, k = 1) {
    block(x, z, 0.65 * k, 0.65 * k);
    if (!vegetation.has(p)) vegetation.set(p, []);
    vegetation
      .get(p)
      .push({
        x: x + bend(z),
        y: 0,
        z,
        h: 6.6 * k,
        w: 2.7 * k,
        kind: "street",
        color: 0x688541,
      });
  }
  function fence(p, z) {
    box(p, 9.35, 0.31, z, 0.32, 0.63, 6, plaster, "stone");
    for (let n = 0; n < 2; n++) {
      box(p, 9.35, 0.94, z - 3 + n * 3, 0.4, 1.9, 0.4, plaster, "stone");
      box(p, 9.35, 1.9, z - 3 + n * 3, 0.51, 0.12, 0.51, white, "stone");
    }
    for (let i = 0; i < 21; i++)
      box(p, 9.35, 1.114, z + (i * 6) / 21 - 3, 0.036, 1.09, 0.036, iron);
    for (const y of [0.72, 1.47]) box(p, 9.35, y, z, 0.048, 0.056, 6, iron);
    block(9.35, z, 0.4, 6);
  }
  function flag(p, x, z) {
    cyl(p, x, 2.56, z, 0.05, 5.12, 0.05, metal);
    for (let i = 0; i < 9; i++)
      for (let f = 0; f < 2; f++)
        box(
          p,
          x + Math.sin(i * 0.92) * 0.09,
          4.86 - 0.34 * f - i * 0.024,
          z + 0.07 + i * 0.123,
          0.026,
          0.345,
          0.16,
          f ? white : red,
          "base",
          -0.16,
          0.5 * Math.cos(i * 0.92),
        );
  }
  const metal = 0x94968f;
  function shop(p, x, z, n) {
    const g = group(p, x, 0, z);
    g.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    const high = n % 3 !== 1,
      h = high ? 6.9 : 3.7;
    block(x, z, 7, 7.94);
    box(
      g,
      0,
      h / 2,
      0,
      7.95,
      h,
      7,
      [0xf1d5a1, 0xc5d4d4, 0xffeedc, 0xffce93][n % 4],
      "wall",
    );
    if (Math.abs(x) > 15) {
      for (const side of [-1, 1]) {
        for (const level of [1.88, 5.2]) {
          if (level > h) continue;
          for (const col of [-1.52, 1.52]) {
            box(g, side * 3.98, level, col, 0.09, 1.45, 1.19, 0x324041);
            box(g, side * 4.05, level, col, 0.1, 1.5, 0.095, wood);
            box(g, side * 4.04, level - 0.75, col, 0.23, 0.126, 1.49, plaster);
          }
        }
      }
    }
    part(g, "roof", 0, h + 0.92, 0, 8.8, 2, 8.5, 0xffd1ba, "roof");
    for (const s of [-1, 1]) {
      const panel = part(
        g,
        "plane",
        s * 1.88,
        1.59,
        3.53,
        3.75,
        3.19,
        1,
        white,
        "facades",
      );
      const uv = panel.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(
          i,
          (((n + (s > 0 ? 1 : 0)) % 4) + 0.018 + 0.964 * uv.getX(i)) / 4,
          0.505 + 0.49 * uv.getY(i),
        );
      }
    }
    if (high)
      for (let i = -1; i <= 1; i++) {
        box(g, i * 2.35, 5.29, 3.52, 1.74, 1.94, 0.16, 0x263238);
        for (let j = -1; j <= 1; j++)
          box(g, i * 2.35 + j * 0.76, 5.29, 3.635, 0.078, 2, 0.12, wood);
        box(g, i * 2.35, 5.69, 3.635, 1.72, 0.09, 0.12, wood);
        box(g, i * 2.35, 4.27, 3.62, 2, 0.15, 0.38, plaster);
      }
    for (const s of [-1, 1]) {
      box(g, s * 3.6, 1.8, 4.45, 0.36, 3.65, 0.36, plaster, "stone");
      box(g, s * 3.6, 0.65, 4.45, 0.5, 1.3, 0.5, plaster, "stone");
    }
    box(
      g,
      0,
      3.35,
      4.14,
      7.97,
      0.14,
      2.42,
      n % 2 ? 0x70472b : 0x49675f,
      "base",
      0.21,
    );
    part(g, "plane", 0, 3.43, 5.38, 5.55, 1.04, 1, n % 8, "sign");
    box(g, 0, 2.53, 4.4, 4, 0.054, 0.08, 0xffe7a5, "glow");
  }
  function palm(p, x, z) {
    const k = 0.7 + rnd() * 0.68;
    const g = group(p, x, 0, z);
    g.scale.setScalar(k);
    rod(g, [0, 0, 0], [0.42, 7, 0], 0.23, 0xc6aa82, "wood");
    for (let i = 0; i < 9; i++) {
      const leaf = group(g, 0.42, 7, 0);
      leaf.rotation.y = i * 2.4;
      leaf.rotation.x = (i % 4) * 0.28 - 0.37;
      for (let n = 0; n < 3; n++) {
        const a = -0.63 + n * 0.64;
        const o = group(leaf, 0, [0.4, 0.67, 0.3][n], 0.65 + n * 1.17);
        o.rotation.x = a;
        for (let v = 0; v < 3; v++) {
          const w = 0.83 * (1 - n * 0.16);
          box(
            o,
            0,
            0,
            -0.45 + v * 0.425,
            w,
            0.035,
            0.406,
            v % 2 ? 0x516921 : 0x728834,
          );
        }
      }
    }
  }
  function bench(p, x, z) {
    block(x, z, 0.62, 2.1);
    for (const t of [-1, 1])
      box(p, x, 0.32, z + t * 0.72, 0.49, 0.51, 0.14, iron);
    for (let n = 0; n < 4; n++)
      box(p, x + n * 0.148 - 0.22, 0.586, z, 0.133, 0.066, 2.08, wood);
    for (let n = 0; n < 3; n++)
      box(
        p,
        x + 0.22 + 0.032 * n,
        0.73 + n * 0.137,
        z,
        0.088,
        0.11,
        2.08,
        wood,
      );
  }
  const city = group(scene);
  for (const z of [-34, -7, 6, 24, 36]) bench(city, 8.72, z);
  for (let i = 0; i < 100; i++) {
    const z = 40 - 83 * rnd();
    if (Math.abs(z) < 6 || Math.abs(z + 18) < 5) continue;
    part(
      city,
      "plane",
      8.95,
      rnd() * 0.54 + 0.28,
      z,
      0.93,
      0.93,
      1,
      0x759639,
      "leaves",
      0,
      1.4 + rnd(),
    );
  }
  for (let i = 0; i < 105; i++)
    box(
      city,
      4.2 + 4.7 * rnd(),
      0.131,
      39 - 70 * rnd(),
      0.069,
      0.012,
      0.156,
      i % 2 ? 0x81603c : 0xb59449,
      "base",
      0,
      rnd() * 6,
    );
  for (const z of [9, -9, 32, -31]) palm(city, 41, z);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = 27 + 5.5 * Math.cos(a),
      z = -19 + 5.5 * Math.sin(a);
    cyl(city, x, 7.2, z, 0.78, 14.4, 0.78, white, "stone");
  }
  for (const [y, w, h] of [
    [14, 12.7, 0.8],
    [15, 14, 1.4],
    [17, 14.4, 3.3],
    [18.7, 15, 0.5],
    [19.1, 14, 0.27],
    [7, 11.6, 0.42],
  ])
    part(
      city,
      new T.CylinderGeometry(0.5, 0.5, 1, 36),
      27,
      y,
      -19,
      w,
      h,
      w,
      white,
      "stone",
    );
  for (let i = 0; i < 36; i++)
    cyl(
      city,
      27 + 6.9 * Math.cos(i * 0.175),
      19.5,
      -19 + 6.9 * Math.sin(i * 0.175),
      0.065,
      1,
      0.065,
      iron,
    );
  part(city, "ring", 27, 20, -19, 14.4, 14.4, 0.12, iron, "base", Math.PI / 2);
  block(27, -19, 12, 12);
  for (let i = 0; i < 15; i++) {
    const z = 42 - i * 6;
    if (i !== 7 && i !== 10) fence(city, z);
    if (i % 2 === 0) flag(city, 9, z);
  }
  for (let i = 0; i < 9; i++) {
    for (const s of [-1, 1]) tree(city, 12 + i * 6, s * 39, 0.9 + rnd() * 0.6);
    tree(city, 51, i * 9 - 36, 1.45);
  }
  cart(city, 8, 18, block);
  cart(city, 8, -26, block);
  chunk(city, -50, 50);
  const glowTex = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#ffffd6");
    g.addColorStop(0.16, "#ffac4f88");
    g.addColorStop(1, "#ff7d1100");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const glow = new T.SpriteMaterial({
    map: glowTex,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (let start = -306; start < 46; start += 32) {
    const p = group(scene),
      mid = start + 16,
      urban = mid > -50 || mid < -210;
    for (let i = 0; i < 16; i++) {
      const z = start + i * 2 + 1;
      box(p, 0, -0.07, z, 8, 0.14, 2, 0xe4e6ee, "road");
      for (const x of [-3.78, 3.78, 0])
        if (x || i % 3 === 1)
          box(p, x, 0.008, z, x ? 0.095 : 0.123, 0.011, 2, white);
    }
    for (const s of [-1, 1]) {
      const side = s * 6.7;
      if (urban) {
        box(p, side, 0.04, mid, 5.4, 0.15, 32, 0xe4dacc, "tile");
        for (let n = 0; n < 32; n++)
          box(
            p,
            s * 4.08,
            0.062,
            start + n + 0.5,
            0.19,
            0.19,
            1,
            n % 2 ? white : iron,
          );
        box(p, side, 0.122, mid, 0.29, 0.01, 32, 0xc59946);
        for (let j = 0; j < 4; j++)
          if (s < 0 || mid < -210)
            shop(p, s * 13, start + 4 + j * 8, Math.floor(rnd() * 8));
        if (s > 0 && mid < -210) {
          cart(p, 8, mid, block);
          flag(p, 8.7, mid + 6);
        }
        for (let j = 0; j < 3; j++)
          tree(p, s * 4.72, start + 3 + 11 * j, 0.77 + rnd() * 0.44);
      } else {
        // Segment the plots so their edges follow the bends instead of crossing the road.
        for (let n = 0; n < 8; n++) {
          const z = start + 2 + 4 * n;
          for (let j = 0; j < 5; j++) {
            const x = s * (10 + 10 * j),
              y = j * 0.154;
            box(
              p,
              x,
              y - 0.43,
              z,
              10,
              0.84,
              4,
              j % 2 ? 0xb8ce70 : 0xcfd671,
              "grass",
            );
            box(p, x - s * 4.7, y + 0.04, z, 0.53, 0.32, 4, 0x636b35);
            if (!paddies.has(p)) paddies.set(p, []);
            const plants = paddies.get(p);
            // Four clumps on each of the two nearest plots per side; farther rows retain their ground geometry.
            if (j < (profile==="high"?4:profile==="balanced"?3:2))
              for (let row = 0; row < 4; row++) {
                const xx = x + s * (row * 2.3 - 3.4);
                for(const off of [-1.15,0,1.15]) plants.push({
                  x: xx + bend(z+off),
                  z:z+off,
                  y: y + 0.15,
                  h: 0.71+.16*seedAt(xx,z+off,91),
                  color: 0x9eae42,
                });
              }
            if(j>=2){
              if(!grasses.has(p))grasses.set(p,[]);
              for(let t=0;t<6;t++){
                const zz=z-1.7+t*.53, xx=x+s*(4.2+.3*seedAt(x,zz,31));
                grasses.get(p).push({x:xx+bend(zz),z:zz,y:y+.025,color:0x839548});
              }
            }
            for (let row = 0; row < 4; row++)
              box(
                p,
                x + s * (row * 2.3 - 3.4),
                y + 0.069,
                z,
                1.51,
                0.16,
                4,
                (n + j) % 2 ? 0x99aa45 : 0x8c9f3a,
                "grass",
              );
          }
        }
        palm(p, s * (11 + rnd() * 7), start + 10);
        for (let n = 0; n < 4; n++)
          tree(p, s * (19 + rnd() * 49), start + n * 4, 0.72 + rnd() * 0.72);
        if (s === -1 || mid < -130) shop(p, s * 17, mid, 2);
        for (let n = 0; n < 5; n++) {
          const z = start + n * 6 + 2;
          cyl(p, s * 4.6, 0.45, z, 0.16, 0.9, 0.16, white);
          cyl(p, s * 4.6, 0.75, z, 0.17, 0.22, 0.17, iron);
        }
      }
      for (let k = 0; k < 2; k++) {
        const z = start + k * 16 + 5,
          x = s * 5.2;
        cyl(p, x, 3.1, z, 0.106, 6.2, 0.106, iron);
        rod(p, [x, 5.9, z], [s * 3.6, 6.47, z], 0.085, iron);
        box(p, s * 3.6, 6.45, z, 0.64, 0.093, 0.34, 0xffe4a2, "glow");
        const sprite = new T.Sprite(glow);
        sprite.scale.set(3, 3, 1);
        sprite.position.set(s * 3.6 + bend(z), 6.32, z);
        nightFx.add(sprite);
        lamps.push(sprite.position);
      }
    }
    for (let k = 0; k < (urban ? 3 : 1); k++) {
      for (let n = 0; n < 8; n++) {
        const point = (i) => [
          -5.2 - k * 0.12,
          5.8 - 0.52 * Math.sin((i * Math.PI) / 8) + k * 0.24,
          start + 4 * i + 5,
        ];
        box(
          p,
          -5.2 - k * 0.12,
          point(n)[1],
          point(n)[2] + 2,
          0.031,
          0.031,
          4.05,
          iron,
          "base",
          -(point(n + 1)[1] - point(n)[1]) / 4,
        );
      }
    }
    chunk(p, start, start + 32);
  }
  // A narrow low-detail strip keeps the road continuous past the active chunks.
  const far = group(scene);
  for (let z = -344; z < 87; z += 2) {
    box(far, bend(z), -0.027, z, 8, 0.021, 2.05, 0x595857);
    if (z % 6 === 0) box(far, bend(z), -0.014, z, 0.15, 0.01, 1.95, white);
  }
  for (let i = 0; i < 110; i++) {
    const z = rnd() * 410 - 330;
    for (const s of [-1, 1])
      part(
        far,
        "plane",
        s * (50 + rnd() * 30),
        3,
        z,
        26,
        16,
        1,
        0x637738,
        "leaves",
        0,
        0.85 * s,
      );
  }
  bake(far);
  for (const m of far.children) {
    m.castShadow = false;
    m.receiveShadow = true;
  }
  box(scene, 0, -0.26, -120, 650, 0.43, 660, 0xb2cb82, "grass");
  for (const [x, z, h, w] of [
    [-104, -545, 162, 520],
    [112, -501, 106, 384],
    [-356, -200, 87, 450],
    [269, -219, 62, 330],
    [-45, 254, 78, 430],
  ]) {
    const g = new T.ConeGeometry(w / 2, h, 112, 26);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i));
      const f = 1 + 0.118 * Math.sin(5 * a) + 0.04 * Math.sin(29 * a);
      pos.setXYZ(
        i,
        pos.getX(i) * f,
        pos.getY(i) +
          Math.sin(i * 11) * 1.1 +
          Math.min(1, Math.hypot(pos.getX(i), pos.getZ(i)) / 45) *
            (3 * Math.sin(a * 37) +
              7 * Math.cos(a * 9) +
              Math.sin(i * 0.09) * 1.8),
        pos.getZ(i) * f,
      );
    }
    g.computeVertexNormals();
    const mesh = new T.Mesh(
      g,
      applyProceduralSurface(new T.MeshLambertMaterial({ color: 0x253a40, flatShading: true }),"grass"),
    );
    mesh.position.set(x, h * 0.5 - 12, z);
    scene.add(mesh);
  }
  const model = group(scene);
  scooter(model, 0x722e22);
  const rider = person(model, 0x37424e);
  rider.pose(0, 0, true);
  bake(model);
  for (let i = 0; i < 8; i++) {
    const o = i === 0 || i === 5 ? angkot(scene) : model.clone();
    scene.add(o);
    traffic.push({
      o,
      kind: i === 0 || i === 5 ? "van" : "bike",
      z: i === 0 ? 4 : i === 2 ? 20 : 40 - i * 45,
      s: i === 2 ? 1 : i % 2 ? 1 : -1,
      offset: 0,
    });
  }
  scene.remove(model);
  const locals = [];
  for (const [x, z, yaw] of [
    [8.75, 18, 1.57],
    [8.74, -258, 1.57],
    [-6.7, 5, 3.14],
    [7.11, -268, 0],
    [-6.1, -249, 0.7],
    [6.8, -12, 3.14],
  ]) {
    const who = person(
      scene,
      rnd() < 0.5 ? 0xdca389 : 0xa7c4d5,
      locals.length + 1,
    );
    who.pose(0.28, 0.3, false);
    who.body.rotation.y = yaw;
    who.body.position.set(x, 0.12, z);
    who.body.traverse((o) => (o.castShadow = false));
    locals.push({ ...who, x, z, yaw });
  }
  return { walls, chunks, nightFx, traffic, lamps, locals };
}
export function cart(p, x, z, block = () => {}) {
  const g = group(p, x, 0.13, z);
  const metal = 0x94968f;
  block(x, z, 1.23, 2.2);
  box(g, 0, 0.693, 0, 1, 0.75, 1.92, 0x538b8d, "wall");
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      box(g, s * 0.475, 1.43, t * 0.91, 0.068, 1.61, 0.068, wood);
    part(
      g,
      "tyre",
      s * 0.54,
      0.355,
      0,
      0.72,
      0.72,
      0.35,
      iron,
      "base",
      0,
      1.57,
    );
    for (let i = 0; i < 6; i++)
      box(g, s * 0.54, 0.36, 0, 0.024, 0.017, 0.61, metal, "base", i * 0.524);
    box(
      g,
      s * 0.415,
      2.28,
      0,
      1.01,
      0.071,
      2.54,
      s === 1 ? 0x913722 : 0x21445b,
      "base",
      0,
      0,
      -s * 0.28,
    );
  }
  for (const y of [1.075, 1.44, 1.89]) box(g, 0, y, 0, 1.17, 0.06, 2.04, wood);
  for (let i = 0; i < 14; i++)
    ball(
      g,
      -0.33 + rnd() * 0.45,
      i % 2 ? 1.55 : 1.18,
      rnd() * 1.66 - 0.83,
      0.17,
      0.115,
      0.13,
      i % 3 ? 0xf5af40 : 0xb76b22,
    );
  part(g, "plane", 0, 0.766, 1, 1, 0.24, 1, 6, "sign");
  ball(g, 0, 2, 0, 0.155, 0.17, 0.155, 0xffdc85, "glow");
  for (const s of [-1, 1]) {
    box(g, -0.1, 0.46, 1.48 * s, 0.45, 0.08, 0.45, 0x8d4633);
    for (const t of [-1, 1])
      box(g, t * 0.15 - 0.1, 0.23, 1.48 * s, 0.047, 0.46, 0.39, 0x8d4633);
  }
}
