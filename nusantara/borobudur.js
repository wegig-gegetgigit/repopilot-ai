// Local dimensions in metres. A playable interpretation, not a survey model.
import * as T from "three";
import { applyProceduralSurface } from "./procedural-texture.js";
export const BX = -1534,
  BZ = 14474,
  BASE = 268.5;
const tau = 2 * Math.PI;
const levels = [59, 54, 49, 44, 39, 34];
const rings = [
  [29, 26, 32],
  [23, 20, 24],
  [17, 14, 16],
];
const rise = 2.9,
  cap = 6 * rise;
const bells = rings.flatMap(([, radius, count], i) =>
  Array.from({ length: count }, (_, j) => {
    const a = (tau * (j + 0.5)) / count;
    return {
      a,
      x: Math.sin(a) * radius,
      z: Math.cos(a) * radius,
      y: cap + 1.7 * (i + 1),
      i,
    };
  }),
);
export function extent(x, z) {
  return Math.max(Math.abs(x - BX), Math.abs(z - BZ));
}
function offset(t, r) {
  return t < r * 0.42 ? 0 : t < r * 0.75 ? 2 : 4;
}
export function deck(x, z) {
  const u = Math.abs(x - BX),
    v = Math.abs(z - BZ),
    r = Math.hypot(u, v),
    d = Math.max(u, v),
    s = Math.min(u, v);
  if (d > 63) return 0;
  let h = 0;
  for (const edge of levels) {
    if (d > edge - offset(s, edge))
      return (
        h + (s < 1.92 ? rise * T.MathUtils.clamp((edge + 4 - d) / 4, 0, 1) : 0)
      );
    if (s > edge - 4) return h;
    h += rise;
  }
  for (const [edge] of rings) {
    if (r > edge)
      return (
        h + (s < 1.92 ? 1.7 * T.MathUtils.clamp((edge + 3 - d) / 3, 0, 1) : 0)
      );
    h += 1.7;
  }
  return h;
}
export function solid(x, z) {
  const u = x - BX,
    v = z - BZ,
    r = Math.hypot(u, v);
  if (r < 5.9) return true;
  if (r < 29) return bells.some((p) => (p.x - u) ** 2 + (p.z - v) ** 2 < 3.15);
  const d = Math.max(Math.abs(u), Math.abs(v)),
    s = Math.min(Math.abs(u), Math.abs(v));
  if (s < 1.76) return false;
  return (
    levels.some(
      (edge) =>
        s < edge - 3.8 && Math.abs(d - edge + offset(s, edge) + 0.38) < 0.94,
    ) ||
    (s < 2.37 && d < 63 && d > 29)
  );
}

// Flatten only the courtyard, blending back into the SRTM hill at its edges.
export function prepareSite(map, x, z, r) {
  if (extent(x, z) > r + 130) return false;
  const raw = map.height;
  map.height = (a, b) =>
    T.MathUtils.lerp(
      BASE,
      raw(a, b),
      T.MathUtils.smoothstep(extent(a, b), 76, 123),
    );
  map.buildings = map.buildings.filter(
    (b) => !b[3].some(([a, b]) => extent(a, b) < 74),
  );
  map.lines = map.lines.filter(
    (l) => extent(l[0], l[1]) > 73 && extent(l[2], l[3]) > 73,
  );
  map.objects = map.objects.filter(([a, b]) => extent(a, b) > 74);
  map.spots = map.spots.filter((p) => extent(p.x, p.z) > 74);
  return true;
}

// Tileable andesite, carved lotus frieze, and perforated stupa masonry.
function texture(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let seed = 43;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  g.fillStyle = "#353630";
  g.fillRect(0, 0, 512, 512);
  const unit = kind === "grille" || kind === "square" ? 128 : 64;
  for (let j = 0; j < 512; j += unit)
    for (let i = -((j / unit) % 2) * 64; i < 512; i += 128) {
      const a = 103 + random() * 38;
      g.fillStyle = "rgb(" + a + "," + (a - 3) + "," + (a - 10) + ")";
      g.fillRect(i + 1, j + 1, 126, unit - 2);
      g.fillStyle = "#ffffff38";
      g.fillRect(i + 1, j + 1, 126, 3);
      g.fillRect(i + 1, j + 1, 3, unit - 2);
      g.fillStyle = "#0003";
      g.fillRect(i + 1, j + unit - 5, 126, 4);
      if (unit === 128) {
        g.save();
        g.translate(i + 64, j + 64);
        if (kind === "grille") g.rotate(Math.PI / 4);
        g.fillStyle = "#282621";
        g.fillRect(-40, -40, 80, 80);
        g.fillStyle = "#bbb29d";
        g.fillRect(-39, 34, 78, 6);
        g.clearRect(-34, -34, 68, 68);
        g.restore();
      }
    }
  if (kind === "lotus") {
    for (let i = 0; i < 4; i++) {
      g.lineWidth = 9;
      g.strokeStyle = i % 2 ? "#454439" : "#ada797";
      g.strokeRect(i * 13 + 7, i * 13 + 7, 498 - i * 26, 498 - i * 26);
    }
    g.translate(256, 256);
    for (let k = 0; k < 16; k++) {
      g.rotate(tau / 16);
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        g.moveTo(0, 33);
        g.quadraticCurveTo(62 - 12 * j, 118, 0, 194 - 15 * j);
        g.quadraticCurveTo(-62 + 12 * j, 118, 0, 33);
        g.fillStyle = ["#37342e", "#b8b19a", "#69665b"][j];
        g.fill();
      }
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? "#b2ad97" : "#434035";
      g.beginPath();
      g.arc(0, 0, 61 - 11 * i, 0, tau);
      g.fill();
    }
  }
  const img = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const grain =
      (random() - 0.5) * 55 + 9 * Math.sin(i * 0.00014) * Math.cos(i * 0.003);
    for (let k = 0; k < 3; k++) img.data[i + k] += grain;
  }
  g.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
let materials;
function masonry() {
  if (materials) return materials;
  materials = {};
  for (const kind of ["stone", "lotus", "grille", "square", "round"]) {
    const holes = kind === "grille" || kind === "square";
    const mat = new T.MeshPhongMaterial({
      map: texture(kind), shininess:7, specular:0x101410,
      side: holes ? T.DoubleSide : T.FrontSide,
      alphaTest: holes ? 0.5 : 0,
    });
    if (kind === "stone")
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
     vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     vMapUv=uv*vec2(abs(normal.x)>.5?dims.z:dims.x,abs(normal.y)>.5?dims.z:dims.y)/3.4;`,
        );
      };
    applyProceduralSurface(mat,"stone",true);
    materials[kind] = mat;
  }
  return materials;
}
// Instance each repeated profile as one draw call, including all 72 lattice bells.
export function temple(low) {
  const root = new T.Group(),
    mats = masonry(),
    parts = [];
  root.name = "Candi Borobudur";
  function part(name, g, mat = "round", u = 1, v = 1) {
    const list = [];
    if (u !== 1 || v !== 1) {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
    }
    parts.push({ name, list, g, mat });
    return (x, y, z, w, h, d, angle = 0, shade = 1) =>
      list.push({ x, y, z, w, h, d, angle, shade });
  }
  const blocks = part("Andesit", new T.BoxGeometry(), "stone");
  const panel = part("Padma", new T.BoxGeometry(), "lotus");
  const lathe = (name, points, n, mat = "round", u = 1, v = 1) =>
    part(
      name,
      new T.LatheGeometry(
        points.map((p) => new T.Vector2(...p)),
        n,
      ),
      mat,
      u,
      v,
    );
  const disc = lathe(
    "Teras lingkar",
    [
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    low ? 64 : 96,
    "round",
    28,
    13,
  );
  const rim = lathe(
    "Pelipit",
    [
      [1, 0],
      [1, 1],
      [0.96, 1],
    ],
    64,
    "round",
    30,
    1,
  );
  // A bell rests on a stepped plinth, with a square harmika and tapering spire.
  const foot = lathe(
    "Kaki stupa",
    [
      [1.64, 0],
      [1.64, 0.2],
      [1.48, 0.24],
      [1.43, 0.4],
      [1.55, 0.48],
      [1.55, 0.59],
      [1.35, 0.69],
      [0, 0.69],
    ],
    low ? 12 : 24,
    "round",
    3,
  );
  const profile = [
    [1.35, 0.65],
    [1.32, 1.05],
    [1.13, 1.55],
    [0.84, 2.04],
    [0.48, 2.31],
  ];
  const meshBell = lathe(
    "Stupa belah ketupat",
    profile,
    low ? 16 : 32,
    "grille",
    4,
    1,
  );
  const topBell = lathe(
    "Stupa bukaan persegi",
    profile,
    low ? 16 : 32,
    "square",
    4,
    1,
  );
  const finial = lathe(
    "Puncak",
    [
      [0.53, 2.27],
      [0.53, 2.38],
      [0.39, 2.43],
      [0.37, 2.65],
      [0.31, 2.69],
      [0.18, 3.55],
      [0.1, 3.7],
      [0, 3.71],
    ],
    low ? 10 : 20,
  );
  const idol = lathe(
    "Arca",
    [
      [0.52, 0],
      [0.56, 0.14],
      [0.29, 0.28],
      [0.31, 0.59],
      [0.18, 0.77],
      [0.11, 0.79],
      [0.17, 0.97],
      [0.14, 1.09],
      [0.07, 1.14],
      [0.04, 1.23],
      [0, 1.25],
    ],
    low ? 7 : 10,
  );
  for (const p of bells) {
    const { x, y, z, a, i } = p;
    foot(x, y, z, 1, 1, 1, a, 0.82);
    idol(x, y + 0.69, z, 1.14, 1.24, 1.14, a, 0.48);
    (i === 2 ? topBell : meshBell)(x, y, z, 1, 1, 1, a);
    finial(x, y, z, 1, 1, 1, a);
    blocks(x, y + 2.52, z, 0.79, 0.32, 0.79, a, 0.86);
  }
  rings.forEach(([r], i) => {
    const y = cap + 1.7 * i;
    disc(0, y - 0.04, 0, r, 1.74, r, 0, 0.88);
    for (const q of [0.12, 0.36, 1.39, 1.59])
      rim(0, y + q, 0, r + 0.18, 0.1, r + 0.18, 0, q === 1.39 ? 0.56 : 1.1);
  });
  // Keep soft foot shadows in the low preset even when hardware shadows turn off.
  const shadows = part(
    "Bayangan stupa",
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    "shadow",
  );
  if (!mats.shadow) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d"),
      g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#12121aea");
    g.addColorStop(0.56, "#171721ad");
    g.addColorStop(1, "#13152400");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    mats.shadow = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    });
  }
  for (const { x, z, y } of bells)
    shadows(x + 0.64, y + 0.016, z - 0.48, 4.2, 1, 6.1, -0.94);
  const crown = cap + 5.1;
  shadows(2.4, crown + 0.02, -1.8, 14, 1, 22, -0.94);

  lathe(
    "Stupa induk",
    [
      [5.9, 0],
      [5.9, 0.48],
      [5.52, 0.58],
      [5.52, 1.1],
      [5.16, 1.22],
      [5.15, 1.65],
      [4.89, 1.8],
      [4.78, 3.35],
      [4.4, 4.77],
      [3.65, 6.23],
      [2.8, 7.3],
      [1.8, 8.1],
      [1.68, 8.3],
      [1.93, 8.39],
      [1.9, 8.7],
      [0, 8.72],
    ],
    48,
    "round",
    10,
    4,
  )(0, crown, 0, 1, 1, 1);
  blocks(0, crown + 9.21, 0, 2.94, 1.15, 2.94);
  blocks(0, crown + 9.86, 0, 3.24, 0.25, 3.24);
  lathe(
    "Yasti",
    [
      [1.15, 0],
      [1.15, 0.22],
      [0.94, 0.32],
      [0.65, 1.2],
      [0.29, 2.64],
      [0, 2.66],
    ],
    24,
  )(0, crown + 9.93, 0, 1, 1, 1);

  // Split the horizontal surface into strips to avoid coplanar faces.

  for (const [i, r] of levels.entries()) {
    const y = i * rise;
    const slab = (cx, w, d) =>
      blocks(cx, y + rise / 2 - 0.04, 0, w, rise + 0.08, 2 * d, 0, 0.87);
    slab(0, 0.84 * r, r);
    for (const sign of [-1, 1]) {
      slab(sign * 0.585 * r, 0.33 * r, r - 2);
      slab(sign * (0.875 * r - 2), 0.25 * r - 4, r - 4);
      slab(sign * (r - 3), 2, 0.75 * r);
      slab(sign * (r - 1), 2, 0.42 * r);
    }
  }
  for (let side = 0; side < 4; side++) {
    const a = (side * tau) / 4,
      s = Math.sin(a),
      c = Math.cos(a);
    function box(x, y, z, w, h, d, shade = 1, fn = blocks) {
      fn(c * x + s * z, y, c * z - s * x, w, h, d, a, shade);
    }
    function stairs(edge, y, h, length, n) {
      for (let j = 0; j < n; j++) {
        const d = edge + length * (1 - (j + 0.5) / n);
        const top = (h * (j + 1)) / n;
        box(
          0,
          y + top / 2,
          d,
          3.88,
          top,
          length / n + 0.01,
          j % 2 ? 0.94 : 1.03,
        );
        if (j % 2 === 0)
          for (const sign of [-1, 1])
            box(
              sign * 2.02,
              y + (top + 0.65) / 2,
              d - length / n / 2,
              0.44,
              top + 0.65,
              (2 * length) / n,
              0.81,
            );
      }
    }
    for (const [i, [edge]] of rings.entries())
      stairs(edge, cap + 1.7 * i, 1.7, 3, 10);
    for (const [i, r] of levels.entries()) {
      const y = rise * i;
      stairs(r, y, rise, 4, 16);
      // Recessed gateways with corbelled lintels and stepped crowns.
      for (const sign of [-1, 1]) {
        box(2.13 * sign, y + 4.01, r, 0.9, 2.46, 1.95, 0.75);
        box(2.13 * sign, y + 5.12, r, 1.24, 0.27, 2.19);
        box(1.92 * sign, y + 5.46, r, 1.38, 0.48, 1.89, 0.84);
        box(1.45 * sign, y + 5.85, r, 1.54, 0.38, 1.67);
        box(sign * 2.13, y + 4.22, r + 1.01, 0.78, 0.9, 0.12, 1, panel);
      }
      for (let j = 0; j < 5; j++)
        box(
          0,
          y + 6.12 + j * 0.32,
          r,
          4.3 - j * 0.82,
          0.32,
          1.84 - j * 0.29,
          j % 2 ? 0.71 : 1,
        );
      box(0, y + 6.18, r + 0.97, 1.12, 1.09, 0.14, 1.12, panel);
      for (const sign of [-1, 1]) {
        const cut = [2.6, r * 0.42, r * 0.75, r - 4];
        for (let j = 0; j < 3; j++) {
          const start = cut[j],
            len = cut[j + 1] - start,
            m = sign * (start + len / 2),
            d = r - 2 * j;
          box(m, y + rise + 0.34, d - 0.4, len, 0.71, 0.82, 0.71);
          for (const [dy, shade] of [
            [0.24, 0.66],
            [0.55, 1.11],
            [2.23, 0.67],
            [2.5, 1],
            [3.66, 1.04],
          ])
            box(m, y + dy, d - 0.26, len, 0.17, 1.05, shade);
          const n = Math.max(1, Math.round(len / 3.9));
          for (let k = 0; k < n; k++) {
            const x = (start + (len * (k + 0.5)) / n) * sign;
            box(x, y + 1.44, d + 0.046, 1.36, 1.36, 0.12, 0.93, panel);
            box(
              x - sign * ((len / n) * 0.48),
              y + 1.4,
              d + 0.07,
              0.31,
              1.7,
              0.24,
              0.86,
            );
            if (!i) continue;
            const u = c * x + s * (d - 0.23),
              v = c * (d - 0.23) - s * x;
            box(x, y + 3.88, d - 0.38, 1.96, 0.35, 1.45, 0.87);
            box(x, y + 4.53, d - 0.76, 1.52, 1.31, 0.51, 0.6);
            idol(u, y + 4, v, 0.96, 0.98, 0.93, a, 1.16);
            box(x, y + 5.22, d - 0.4, 1.88, 0.31, 1.43);
            box(x, y + 5.52, d - 0.4, 1.33, 0.32, 1.09, 0.8);
            if (!low || k % 2 === 0)
              finial(u, y + 4.14, v, 0.86, 0.68, 0.86, a);
          }
        }
      }
    }
  }
  const temp = new T.Object3D();
  for (const { name, g, list, mat } of parts) {
    const mesh = new T.InstancedMesh(g, mats[mat], list.length);
    mesh.name = name;
    list.forEach(({ x, y, z, w, h, d, angle, shade }, i) => {
      temp.position.set(x, y, z);
      temp.scale.set(w, h, d);
      temp.rotation.y = angle;
      temp.updateMatrix();
      mesh.setMatrixAt(i, temp.matrix);
      mesh.setColorAt(i, new T.Color().setScalar(shade));
    });
    mesh.castShadow = mat !== "shadow";
    mesh.receiveShadow = mat !== "shadow";
    root.add(mesh);
  }
  return root;
}
