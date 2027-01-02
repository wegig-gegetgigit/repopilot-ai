import * as T from "three";
import rice from "./rice.json";
import { paint } from "./kit.js";
import { applyProceduralSurface } from "./procedural-texture.js";
import { riceBudgets, addProceduralRice } from "./procedural-geometry.js";

export const riceField = (id) => Object.hasOwn(rice, id);
export const breeze = { value: 0 };
const hash = (a, b) => Math.abs(Math.sin(a * 7.48 + b * 5.36) * 9683) % 1;
let leaf;
function plants() {
  if (leaf) return leaf;
  const map = paint(128, 128, (c) => {
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 31; i++) {
        const x = 12 + j * 26 + hash(i, j) * 6,
          h = 39 + hash(i + 2, j) * 86,
          s = hash(j, i + 1) * 67 - 33;
        c.strokeStyle = ["#7e9d46", "#d6cf6e", "#52713a", "#b2bb48", "#8eaa41"][
          i % 5
        ];
        c.lineWidth = 1.2 + hash(i, 7) * 1.6;
        c.beginPath();
        c.moveTo(x, 128);
        c.quadraticCurveTo(x + s * 0.33, 128 - h, x + s, 128 - h * 0.76);
        c.stroke();
        if (i % 10 === 0) {
          c.fillStyle = "#f1d16b";
          for (let k = 0; k < 6; k++)
            c.fillRect(
              x + s + Math.sin(k) * 2,
              127 - h * 0.76 + k * 1.7,
              2.4,
              3.9,
            );
        }
      }
  });
  leaf = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.33,
    vertexColors: true,
  });
  leaf.onBeforeCompile = (s) => {
    s.uniforms.windTime = breeze;
    s.vertexShader =
      "uniform float windTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   transformed.x+=uv.y*uv.y*(.04*sin(windTime*2.8+position.x*.63+position.z*.08)+.024*sin(position.z*2.1+windTime*4.));`,
      );
  };
  applyProceduralSurface(leaf,"rice");
  return leaf;
}
// Only seed inside mapped rice polygons. Road and water lines cut gaps in the planting mask.
export function paddy(map, root, x, z, r, low, Batch) {
  const plots = map.areas.filter(([id]) => riceField(id));
  if (!plots.length) return;
  const mask = document.createElement("canvas"),
    w = (mask.width = mask.height = 4 * r),
    c = mask.getContext("2d");
  c.setTransform(2, 0, 0, 2, 2 * (r - x), 2 * (r - z));
  for (const [id, , ring] of plots) {
    c.beginPath();
    for (const [u, v] of ring) c.lineTo(u, v);
    c.fillStyle = id % 3 ? "#fb0000" : "#00ff00";
    c.fill();
  }
  c.strokeStyle = "black";
  c.lineCap = "round";
  for (const [a, b, u, v, type, width] of map.lines)
    if (type === "road" || type === "water") {
      c.lineWidth = width + (width >= 6 ? 3.6 : 1.48);
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(u, v);
      c.stroke();
    }
  const data = c.getImageData(0, 0, w, w).data,
    stems = new Batch(),
    banks = new Batch();
  const soil = new T.Color(0x807136);
  const rice3D = [],
    riceBudget = riceBudgets[map.visualProfile] || (map.eco
      ? riceBudgets.eco
      : low
        ? riceBudgets.low
        : riceBudgets.high);
  function sample(u, v) {
    const i =
      4 * (Math.floor((u - x + r) * 2) + w * Math.floor((v - z + r) * 2));
    if (
      data[i + 3] < 200 ||
      !(data[i] > 150 || data[i + 1] > 150) ||
      map.solids.blocked(u, v, 0.22)
    )
      return 0;
    return data[i] > 150 ? 1 : 2;
  }
  // A single rotation shared with the ground shader keeps texture and plants aligned.
  const X = 0.96 * x + 0.28 * z,
    Z = -0.28 * x + 0.96 * z;
  const reach = map.eco ? 43 : low ? 52 : 88;
  for (let j = Math.floor(Z - reach); j <= Z + reach; j++) {
    for (let i = Math.floor(X - reach); i <= X + reach; i++) {
      let d = (i - X) ** 2 + (j - Z) ** 2;
      if (d > reach ** 2) continue;
      const u = 0.96 * i - 0.28 * j,
        v = 0.28 * i + 0.96 * j,
        kind = sample(u, v);
      if (!kind) continue;
      const y = map.height(u, v),
        n = hash(i, j);
      if (i % 21 === 0 || j % 12 === 0) {
        const edge = i % 21 === 0;
        const at = (a, b, h) => {
          const dx = edge ? b : a,
            dz = edge ? a : b;
          const A = u + 0.96 * dx - 0.28 * dz,
            B = v + 0.28 * dx + 0.96 * dz;
          return [A, map.height(A, B) + h, B];
        };
        banks.quad(
          at(-0.51, -0.205, 0.16),
          at(0.51, -0.205, 0.16),
          at(0.51, 0.205, 0.16),
          at(-0.51, 0.205, 0.16),
          soil,
        );
        for (const side of [-1, 1])
          banks.quad(
            at(-0.51, 0.35 * side, -0.13),
            at(0.51, 0.35 * side, -0.13),
            at(0.51, 0.205 * side, 0.16),
            at(-0.51, 0.205 * side, 0.16),
            soil,
          );
        continue;
      }
      const col = new T.Color(kind === 1 ? 0xefe7c4 : 0xcadcaa).multiplyScalar(
        0.59 + n * 0.32 + 0.13 * Math.sin(i * 0.59 + j * 0.12),
      );
      const count = d < (low ? 225 : 720) ? 3 : d < 1350 ? 2 : 1;
      const h = (kind === 1 ? 0.83 : 0.65) + n * 0.16;
      if (d <= riceBudget.radius ** 2) {
        rice3D.push({
          x: u,
          z: v,
          y,
          h: h * 1.22,
          color: kind === 1 ? 0x9ca34b : 0x79a04a,
          cardColor: col,
          n,
          count,
          d,
        });
        continue;
      }
      for (let k = 0; k < count; k++) {
        const angle = k * 1.57 + n * 0.58,
          dx = 0.74 * Math.cos(angle),
          dz = 0.74 * Math.sin(angle);
        const a = u + 0.12 * n,
          b = v + (k === 2 ? 0.36 : 0);
        stems.quad(
          [a - dx, y - 0.12, b - dz],
          [a + dx, y - 0.12, b + dz],
          [a + dx, y + h, b + dz],
          [a - dx, y + h, b - dz],
          col,
        );
      }
    }
  }
  rice3D.sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
  for (const p of rice3D.slice(riceBudget.cap)) {
    const col = p.cardColor;
    for (let k = 0; k < p.count; k++) {
      const angle = k * 1.57 + p.n * 0.58,
        dx = 0.74 * Math.cos(angle),
        dz = 0.74 * Math.sin(angle);
      const a = p.x + 0.12 * p.n,
        b = p.z + (k === 2 ? 0.36 : 0),
        h = p.h / 1.22;
      stems.quad(
        [a - dx, p.y - 0.12, b - dz],
        [a + dx, p.y - 0.12, b + dz],
        [a + dx, p.y + h, b + dz],
        [a - dx, p.y + h, b - dz],
        col,
      );
    }
  }
  addProceduralRice(root, rice3D.slice(0, riceBudget.cap), breeze);
  banks.finish(
    root,
    applyProceduralSurface(new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      userData: { local: true },
    }),"soil"),
  );
  if (stems.p.length) {
    stems.finish(root, plants());
    root.children.at(-1).castShadow = !map.eco;
  }
}
