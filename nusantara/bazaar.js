import * as T from "three";
import { group, box, cyl, rod, part, paint } from "./kit.js";

// Temporary food stalls in the square are an artistic addition to the mapped streets.
const fare = [
  ["KUPAT TAHU", "Tahu goreng  •  Ketupat  •  Sambal kacang", 12000],
  ["ES DAWET", "Gula jawa  •  Santan  •  Cendol", 5000],
  ["GETUK TRIO", "Singkong  •  Kelapa parut", 10000],
  ["SATE AYAM", "Bumbu kacang  •  Lontong", 18000],
  ["WEDANG RONDE", "Jahe hangat  •  Kacang sangrai", 8000],
  ["SOTO AYAM", "Nasi  •  Telur  •  Perkedel", 12000],
  ["JERUK PERAS", "Hangat  •  Dingin", 6000],
  ["TEMPE MENDOAN", "Cabai rawit  •  Sambal kecap", 5000],
  ["BAKSO SAPI", "Mie kuning  •  Bihun", 15000],
  ["KOPI TUBRUK", "Robusta  •  Arabika", 8000],
];
const paintColors = ["#882f1d", "#18554e", "#b95b20", "#243f59", "#7c3428"];
let signMaterial;
function sign(g, i, x, y, z, w, h, angle = 0) {
  if (!signMaterial) {
    const atlas = paint(768, 11 * 144, (c) => {
      for (let j = 0; j < 11; j++) {
        const y = j * 144;
        const [name, menu, price] = fare[j] || [
          "PASAR ALUN-ALUN",
          "M A G E L A N G   •   K U L I N E R    L O K A L",
        ];
        c.fillStyle = j === 10 ? "#244535" : paintColors[j % 5];
        c.fillRect(0, y, 768, 144);
        c.strokeStyle = "#f8cb7e";
        c.lineWidth = 3;
        c.strokeRect(9, y + 8, 750, 127);
        c.fillStyle = "#fff1c6";
        c.textAlign = "center";
        c.font = "900 68px sans-serif";
        c.fillText(name, price ? 315 : 384, y + 78, price ? 556 : 700);
        c.font = "bold 28px sans-serif";
        c.fillText(menu, price ? 315 : 384, y + 117, price ? 570 : 700);
        if (price) {
          c.fillStyle = "#ffda85";
          c.fillRect(608, y + 19, 133, 106);
          c.fillStyle = "#492815";
          c.font = "700 28px sans-serif";
          c.fillText("Rp", 674, y + 56);
          c.font = "900 54px sans-serif";
          c.fillText(price.toLocaleString("id-ID"), 674, y + 105, 118);
        }
      }
    });
    atlas.anisotropy = 4;
    signMaterial = new T.MeshBasicMaterial({ map: atlas, side: T.DoubleSide });
  }
  const m = part(g, "plane", x, y, z, w, h, 1, 0xffffff, "base", 0, angle);
  const uv = m.geometry.attributes.uv;
  for (let v = 0; v < uv.count; v++)
    uv.setY(v, (10 - i + 0.005 + 0.99 * uv.getY(v)) / 11);
  m.material = signMaterial;
}
export function bazaar(props, map, lamps, low) {
  map.stalls = [];
  const metal = 0x45413b,
    timber = 0x916138;
  const fruit = new T.SphereGeometry(0.5, 5, 4);
  for (const [i, [name, menu, price]] of fare.entries()) {
    const s = i < 5 ? 1 : -1,
      a = -16 + (i % 5) * 4.52,
      b = 34 - s * 3.78;
    const y = map.height(a, b),
      g = group(props, a, y, b);
    g.rotation.y = s > 0 ? 0 : Math.PI;
    const col = paintColors[(i * 3 + (s < 0 ? 1 : 0)) % 5];
    for (const j of [-1, 1]) {
      for (const k of [-1, 1]) {
        cyl(g, 1.92 * j, 1.06, k * 1.37, 0.065, 2.67, 0.065, metal);
        rod(g, [1.92 * j, 2.35, k * 1.37], [0, 3.19, k * 1.37], 0.06, metal);
      }
      box(
        g,
        j * 1.05,
        2.79,
        0,
        2.28,
        0.045,
        3.46,
        col,
        "base",
        0,
        0,
        -j * 0.395,
      );
      box(g, 0, 2.27, j * 1.64, 4.21, 0.31, 0.04, col);
      box(g, j * 2.08, 2.25, 0, 0.04, 0.25, 3.29, col);
      box(g, 0, 2.12, j * 1.64, 4.21, 0.046, 0.046, 0xf5e2a8);
      box(g, j * 1.93, 0.74, -0.7, 0.045, 1.54, 1.56, 0xac9e82);
    }
    for (const side of [-1, 1]) {
      const shade = side * 1.96;
      sign(g, i, shade, 1.24, -0.7, 1.47, 0.38, (side * Math.PI) / 2);
      box(g, shade, 0.32, -0.7, 0.042, 0.62, 1.59, timber, "wood");
      for (let j = 0; j < 7; j++)
        box(g, shade, 0.79, -1.43 + j * 0.24, 0.06, 0.41, 0.03, timber);
    }
    box(g, 0, 3.19, 0, 0.087, 0.11, 3.51, 0xe8c795);
    sign(g, i, 0, 2.34, 1.68, 3.4, 0.57);
    box(g, 0, 1.02, -1.36, 3.84, 2.26, 0.04, 0xad865b, "wall");
    box(g, 0, 1.24, -1.3, 3.83, 0.12, 0.32, timber);
    box(g, 0, 0.35, 1.01, 3.65, 0.91, 0.76, timber, "wood");
    box(g, 0, 0.84, 1.03, 3.83, 0.08, 0.9, 0xd0a373);
    for (let j = -6; j <= 6; j++)
      box(g, j * 0.27, 0.38, 1.398, 0.024, 0.78, 0.025, 0x553826);
    for (let j = -1; j <= 1; j++) {
      box(g, j * 1.15, 0.94, 1.08, 1.05, 0.12, 0.56, 0x734a2c);
      for (let k = 0; k < (low ? 10 : 16); k++) {
        const r = 0.14 + 0.04 * Math.sin(k * 7 + i);
        part(
          g,
          fruit,
          1.15 * j + ((k % 5) - 2) * 0.183,
          1.065 + Math.floor(k / 15) * 0.113,
          1.09 + ((Math.floor(k / 5) % 3) - 1) * 0.144,
          r,
          r,
          r,
          [0xdb8425, 0xc83f26, 0x91ac47, 0xd4ad71, 0x63843d][(i + j + 2) % 5],
        );
      }
    }
    for (let j = 0; j < 9; j++)
      cyl(
        g,
        j * 0.227 - 1.6,
        1.47,
        -1.19,
        0.135,
        0.35,
        0.135,
        [0x9c4125, 0x658448, 0xa97944][j % 3],
      );
    cyl(g, 1.39, 1.18, 0.98, 0.61, 0.53, 0.61, 0xb5b9b5);
    cyl(g, 1.39, 1.46, 0.98, 0.66, 0.055, 0.66, 0xe5ddd4);
    cyl(g, 1.39, 1.53, 0.98, 0.12, 0.1, 0.12, metal);
    for (const j of [-1, 1]) {
      cyl(g, j * 1.3, 2.34, 1.05, 0.025, 0.86, 0.025, metal);
      cyl(g, j * 1.3, 1.92, 1.05, 0.2, 0.13, 0.2, 0xffd997, "glow");
    }
    lamps.push(new T.Vector3(a, y + 2, b + s * 1.8));
    map.solids.line(a - 1.8, b, a + 1.8, b, 1.46);
    map.stalls.push({
      name,
      menu,
      price,
      x: a,
      z: b + 1.56 * s,
      centerZ: b,
      dir: s > 0 ? Math.PI : 0,
    });
    map.aprons.push([
      [a - 2.24, 0, b],
      [a + 2.24, 0, b],
      [a + 2.24, 0, 34],
      [a - 2.24, 0, 34],
    ]);
  }
  // Low planters and stools leave the pedestrian aisle open.
  for (const k of [-1, 1]) {
    const z = 34 + k * 4.5;
    const g = group(props, -19.1, map.height(-19.1, z), z);
    cyl(g, 0, 0.28, 0, 0.74, 0.62, 0.74, 0x875638, "wall");
    cyl(g, 0, 0.57, 0, 0.8, 0.13, 0.8, 0xb56842);
    for (let j = 0; j < 13; j++) {
      const angle = j * 2.4;
      part(
        g,
        fruit,
        0.26 * Math.sin(angle),
        0.92 + 0.18 * Math.cos(angle * 3),
        0.26 * Math.cos(angle),
        0.14,
        1.14,
        0.34,
        j % 2 ? 0x537332 : 0x344b23,
        "base",
        0.6,
        angle,
        0.02,
      );
    }
    map.solids.post(-19.1, z, 0.36);
    for (let j = 0; j < 3; j++) {
      const u = 6.25 + 1.14 * j,
        v = 34 + k * 2.54;
      const stool = group(props, u, map.height(u, v), v);
      cyl(stool, 0, 0.49, 0, 0.54, 0.086, 0.54, 0x912f26);
      for (let i = 0; i < 4; i++)
        cyl(
          stool,
          0.17 * Math.sin(i * 1.57),
          0.207,
          0.17 * Math.cos(i * 1.57),
          0.054,
          0.5,
          0.054,
          timber,
        );
      map.solids.post(u, v, 0.24);
    }
  }
  fruit.dispose();
  const gate = group(props, -20, map.height(-20, 34), 34);
  for (const k of [-1, 1]) {
    cyl(gate, 0, 1.94, k * 2.36, 0.155, 4.27, 0.155, timber);
    map.solids.post(-20, 34 + k * 2.36, 0.14);
    rod(gate, [0, 2.19, k * 2.36], [0, 3.06, k * 1.5], 0.11, timber);
  }
  sign(gate, 10, -0.11, 3.54, 0, 5.54, 1.03, -Math.PI / 2);
  sign(gate, 10, 0.11, 3.54, 0, 5.54, 1.03, Math.PI / 2);
  for (const a of [-16, -7, 2]) {
    for (let j = 0; j < 12; j++) {
      const u = j * 0.38 - 2.28,
        v = u + 0.38;
      rod(
        gate,
        [a + 20, 2.84 + u * u * 0.064, u],
        [a + 20, 2.84 + v * v * 0.064, v],
        0.024,
        metal,
      );
      if (j % 2)
        cyl(
          gate,
          a + 20,
          2.77 + u * u * 0.064,
          u,
          0.102,
          0.148,
          0.102,
          0xffc869,
          "glow",
        );
    }
  }
}
