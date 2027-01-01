import * as T from "three";
import { box, ball, cyl, group, part, paint, rod } from "./kit.js";
const pi = Math.PI,
  tau = 2 * pi;
const ink = 0x262e2f,
  ivory = 0xf3e7c9,
  bronze = 0x805a3f,
  red = 0x98211c,
  gold = 0xf1b23e;
// Original, fictional shop signs. A single atlas is shared by the entire block.
const signs = [
  ["SARI RASA", "OLEH-OLEH KHAS MAGELANG", "#8e241c"],
  ["OPTIK PELITA", "KACAMATA    •    LENSA", "#215e73"],
  ["Toko Sinar", "KAIN & BATIK", "#213f3b"],
  ["LARAS", "SEPATU", "#852f36"],
  ["MADU", "TOKO ROTI", "#975530"],
  ["JAYA", "ELEKTRONIK", "#1e4766"],
  ["SURYA", "ARLOJI", "#2e5550"],
  ["SOTO", "AYAM KAMPUNG", "#93261d"],
  ["BERKAH", "TOKO KELONTONG", "#24604e"],
  ["KEDAI KOPI", "BUKA SETIAP HARI", "#433027"],
  ["PODO MORO", "WARUNG NASI", "#9e3920"],
  ["KURNIA", "FOTOKOPI • ATK", "#1c5267"],
  ["KUPAT TAHU", "MAGELANG", "#793729"],
  ["MAGELANG", "K O T A    S E J U T A    B U N G A", "#214749"],
  ["LIONG HOK BIO", "M A G E L A N G", "#641519"],
  ["JL. ALUN-ALUN BARAT", "KOTA MAGELANG", "#126347"],
  ["JL. PEMUDA", "KOTA MAGELANG", "#126347"],
  ["MENARA AIR", "M A G E L A N G", "#473a32"],
  ["VREDEBURG", "Y O G Y A K A R T A", "#493c2f"],
  ["JL. MALIOBORO", "KOTA YOGYAKARTA", "#085941"],
  ["JL. DIPONEGORO", "KOTA YOGYAKARTA", "#085941"],
  ["PASAR TEMPEL", "S L E M A N", "#155d50"],
  ["TERMINAL MUNTILAN", "M A G E L A N G", "#235580"],
  ["TERMINAL JOMBOR", "S L E M A N", "#235580"],
];
let atlas;
export function label(p, i, x, y, z, w, h, angle = 0) {
  if (!atlas) {
    const t = paint(1024, 1536, (c) => {
      for (const [j, [title, sub, bg]] of signs.entries()) {
        c.save();
        c.translate((j % 2) * 512, Math.floor(j / 2) * 112);
        c.fillStyle = bg;
        c.fillRect(0, 0, 512, 112);
        c.strokeStyle = "#f7eac1b5";
        c.lineWidth = 2;
        c.strokeRect(7, 6, 498, 100);
        c.textAlign = "center";
        c.fillStyle = j === 14 ? "#ffc361" : "#fff0d2";
        c.font = "900 56px sans-serif";
        c.fillText(title, 256, 63, 470);
        c.font = "bold 21px sans-serif";
        c.fillStyle = "#f7d58a";
        c.fillText(sub, 256, 91, 468);
        for (let a = 0; a < 180; a++) {
          c.fillStyle = "#24180620";
          c.fillRect((a * 39.2) % 512, (a * a * 5.2) % 112, 3, 2);
        }
        c.restore();
      }
    });
    t.anisotropy = 4;
    atlas = new T.MeshLambertMaterial({
      map: t,
      emissiveMap: t,
      emissive: 0x888888,
      side: T.DoubleSide,
    });
  }
  const m = part(p, "plane", x, y, z, w, h, 1, 0xffffff, "base", 0, angle);
  m.material = atlas;
  const uv = m.geometry.attributes.uv;
  for (let j = 0; j < uv.count; j++)
    uv.setXY(
      j,
      ((i % 2) * 512 + 2 + 508 * uv.getX(j)) / 1024,
      1 - (Math.floor(i / 2) * 112 + 110 - 108 * uv.getY(j)) / 1536,
    );
}
function lamp(p, map, lights, x, z) {
  const y = map.height(x, z),
    post = group(p, x, y, z);
  map.solids.post(x, z, 0.18);
  cyl(post, 0, 0.46, 0, 0.33, 1.2, 0.33, ink);
  cyl(post, 0, 2.23, 0, 0.116, 4.1, 0.116, ivory);
  for (const s of [-1, 1]) {
    rod(post, [0, 3.6, 0], [0, 4.18, s * 0.73], 0.064, ivory);
    box(post, 0, 4.17, s * 0.53, 0.09, 0.09, 1.19, ivory);
    const Z = s * 0.98;
    cyl(post, 0, 4.25, Z, 0.21, 0.21, 0.21, ink);
    part(
      post,
      new T.CylinderGeometry(0.5, 0.32, 1, 6),
      0,
      4.59,
      Z,
      0.395,
      0.56,
      0.395,
      0xffdfa3,
      "glow",
    );
    part(post, "roof", 0, 4.97, Z, 0.59, 0.23, 0.59, ink);
    cyl(post, 0, 5.09, Z, 0.044, 0.22, 0.044, bronze);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 8,
      b = ((i + 1) * pi) / 8;
    rod(
      post,
      [0, 4.2 + 0.52 * Math.sin(a), 0.53 * Math.cos(a)],
      [0, 4.2 + 0.52 * Math.sin(b), 0.53 * Math.cos(b)],
      0.097,
      0x35736d,
    );
  }
  lights.push(new T.Vector3(x, y + 4.42, z));
}
let frond;
function palm(p, map, trees, x, z, h) {
  if (!frond) {
    const texture = paint(128, 384, (c) => {
      c.strokeStyle = "#eeeeee";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(64, 384);
      c.lineTo(64, 0);
      c.stroke();
      for (let i = 0; i < 64; i++)
        for (const side of [-1, 1]) {
          const y = 4 + i * 6,
            t = y / 384;
          c.fillStyle = ["#c8c8c8", "#d6d6d6", "#fff", "#aaa"][
            (i + side + 1) % 4
          ];
          const x = 64 + side * (61 - 12 * Math.sin(i * 8.1));
          c.beginPath();
          c.moveTo(64, y);
          c.lineTo(x, y - 20 * t - 14);
          c.lineTo(x - side * 12, y - 11 * t - 4);
          c.lineTo(64, y + 9);
          c.fill();
        }
    });
    frond = new T.MeshLambertMaterial({
      map: texture,
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: 0.36,
    });
  }
  const g = group(p, x, map.height(x, z), z);
  trees.push([x, z, 1.15]);
  map.solids.post(x, z, 0.23);
  part(
    g,
    new T.CylinderGeometry(0.14, 0.25, 1, 8),
    0,
    h * 0.5 - 0.18,
    0,
    1,
    h + 0.44,
    1,
    0xb8a189,
    "wood",
  );
  for (let i = 0; i < 6; i++)
    cyl(g, 0, h - i * 0.15, 0, 0.36, 0.072, 0.36, 0x685c43);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399,
      h0 = i % 4,
      b = group(g, 0, h, 0);
    b.rotation.y = a;
    const shape = new T.PlaneGeometry(1, 1, 2, 9);
    const v = shape.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const t = 0.5 - v.getY(j),
        k = v.getX(j);
      v.setXYZ(
        j,
        k * (0.14 + Math.pow(Math.sin(t * pi), 0.55) * 0.96),
        (2.8 + h0 * 0.79) * t - 5.15 * t * t - 0.46 * Math.abs(k),
        t * (2.98 - h0 * 0.37),
      );
    }
    shape.computeVertexNormals();
    part(
      b,
      shape,
      0,
      0,
      0,
      1,
      1,
      1,
      [0x42592b, 0x6e772f, 0x526b33, 0x85903d][h0],
    ).material = frond;
  }
}
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 48);
export function waterTower(p, map, trees, lights, near) {
  const X = 8,
    Z = -17,
    g = group(p, X, map.height(X, Z), Z);
  const brown = 0x79594b,
    trim = 0xd7c8b0;
  function ring(y, r, h, col) {
    part(g, drum, 0, y, 0, r * 2, h, r * 2, col, "stone");
  }
  ring(1, 7.95, 2.82, 0x925043);
  ring(2.45, 8.21, 0.29, 0x3d332c);
  ring(8.8, 2.73, 13, 0x62473a);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      s = group(g);
    s.rotation.y = a;
    const rad = 7.22;
    box(s, 0, 8.64, rad, 0.67, 12.72, 0.79, brown, "stone");
    for (const y of [2.91, 8.17, 14.17]) {
      box(s, 0, y, rad, 0.95, 0.74, 0.96, 0x715548, "stone");
      box(s, 0, y, 3.95, 0.41, 0.56, 6.92, brown, "stone");
      box(s, 0, y, rad - 0.135, 2.95, 0.52, 0.48, brown, "stone", 0, pi / 16);
    }
    box(s, 0, 1.24, 7.94, 1.4, 1.32, 0.08, 0x433f36);
    if (near)
      for (let j = -2; j <= 2; j++)
        box(s, 0, 1.24 + j * 0.235, 8, 0.99, 0.085, 0.06, trim);
  }
  for (const [y, r, h, c] of [
    [14.66, 8.1, 0.61, brown],
    [15.12, 8.68, 0.33, 0x4c3c31],
    [17.38, 8.64, 4.3, brown],
    [19.54, 8.82, 0.24, 0x433933],
    [19.77, 9.03, 0.22, 0x54473c],
  ])
    ring(y, r, h, c);
  for (let i = 0; i < 48; i++) {
    const s = group(g);
    s.rotation.y = (tau * i) / 48;
    box(s, 0, 17.5, 8.66, 1.045, 3.56, 0.055, trim);
    box(s, 0, 17.5, 8.694, 0.827, 3.29, 0.044, 0x614838, "stone");
  }
  const frame = group(g, 0, 20, 4);
  frame.rotation.y = -0.57;
  for (let j = -3; j <= 3; j++)
    box(frame, 1.36 * j, 1.06, 0, 0.066, 2.51, 0.09, ink);
  for (const h of [0.38, 2.15]) box(frame, 0, h, 0, 8.8, 0.06, 0.09, ink);
  label(frame, 17, 0, 1.28, 0.08, 8.3, 1.62);
  map.solids.post(X, Z, 8.03);
  for (const [x, z, h] of [
    [-6, -15, 8.6],
    [21, -10, 10],
    [24, -28, 9],
    [-5, -33, 9.2],
    [32, -39, 8],
    [36, 0, 7.3],
  ])
    palm(p, map, trees, x, z, h);
  for (const [x, z] of [
    [-12, -5],
    [-11, -29],
    [26, -3],
    [31, -22],
    [-27.1, 45.6],
    [-24.8, 27],
    [-22.4, 7.3],
    [-20, -9],
  ])
    lamp(p, map, lights, x, z);
}

// Lanterns share two materials with the market lighting.
function lantern(p, x, y, z, size = 1) {
  const g = group(p, x, y, z);
  g.scale.setScalar(size);
  ball(g, 0, 0, 0, 0.67, 0.58, 0.67, 0xde3214, "glow");
  for (const s of [-1, 1]) cyl(g, 0, 0.26 * s, 0, 0.29, 0.062, 0.29, gold);
  cyl(g, 0, -0.43, 0, 0.067, 0.3, 0.067, 0xeb8d25);
}
function wire(p, a, b, sag, count, scale) {
  const at = (t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
    a[2] + (b[2] - a[2]) * t,
  ];
  for (let j = 0; j < count; j++) {
    const pt = at(j / count);
    rod(p, pt, at((j + 1) / count), 0.031, ink);
    if (j) lantern(p, pt[0], pt[1] - 0.27 * scale, pt[2], scale);
  }
}
// A curved tile roof is a set of grids. Keep the ridge and eaves continuous.
function curvedRoof(p, w, d, y, h, low) {
  const g = group(p, 0, y, 0);
  for (const side of [-1, 1]) {
    const point = (u, t) => [
      u * w * (1 - 0.15 * t),
      h * (0.36 * t + 0.64 * t * t) +
        Math.pow(Math.abs(u), 7) * (1.35 - 0.33 * t),
      side * d * (1 - t),
    ];
    const shape = new T.PlaneGeometry(1, 1, 24, 7);
    const v = shape.attributes.position,
      uv = shape.attributes.uv;
    for (let i = 0; i < v.count; i++) {
      const u = uv.getX(i) * 2 - 1,
        t = uv.getY(i);
      v.setXYZ(i, ...point(u, t));
      uv.setXY(i, (u + 1) * 0.5, t);
    }
    shape.computeVertexNormals();
    part(g, shape, 0, 0, 0, 1, 1, 1, 0x886b5b, "roof");
    const n = low ? 24 : 60;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      for (let j = 0; j < 3; j++)
        rod(
          g,
          point(u, j / 3),
          point(u, (j + 1) / 3),
          i % 6 === 0 ? 0.124 : 0.068,
          0xb78e72,
        );
    }
    for (let i = 0; i < 24; i++) {
      const a = point(i / 12 - 1, 0),
        b = point((i + 1) / 12 - 1, 0);
      for (const [drop, size, col] of [
        [0.24, 0.48, red],
        [0.03, 0.095, gold],
        [0.5, 0.108, 0x701913],
      ]) {
        const x = (a[0] + b[0]) / 2,
          z = a[2];
        box(
          g,
          x,
          (a[1] + b[1]) / 2 - drop,
          z,
          Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.04,
          size,
          0.26,
          col,
          "base",
          0,
          0,
          Math.atan2(b[1] - a[1], b[0] - a[0]),
        );
      }
    }
    for (const s of [-1, 1]) {
      const a = point(s, 0);
      rod(g, a, [a[0] + s * 0.32, a[1] + 0.72, a[2]], 0.14, gold);
      ball(g, a[0] + s * 0.32, a[1] + 0.71, a[2], 0.27, 0.29, 0.27, 0x347963);
      for (let j = 0; j < 6; j++)
        rod(g, point(s, j / 6), point(s, (j + 1) / 6), 0.23, red);
    }
  }
  for (let j = 0; j < 24; j++) {
    const at = (i) => [
      w * 0.85 * (i / 12 - 1),
      h + 0.21 + Math.pow(Math.abs(i / 12 - 1), 7) * 1.02,
      0,
    ];
    rod(g, at(j), at(j + 1), 0.48, red);
  }
  for (const s of [-1, 1]) {
    const arch = (i) => [
      s * (0.6 + i * 0.41),
      h + 0.75 + Math.sin(i * 0.78) * 0.32,
      0,
    ];
    for (let i = 0; i < 10; i++) {
      rod(g, arch(i), arch(i + 1), 0.19, 0x438473);
      ball(g, ...arch(i), 0.21, 0.31, 0.18, gold);
    }
  }
  ball(g, 0, h + 1.08, 0, 0.69, 0.69, 0.69, 0xd78621);
}
export function liong(p, map, lights, low) {
  const X = 154.45,
    Z = 139,
    y = map.height(X, Z);
  const g = group(p, X, y, Z);
  g.rotation.y = pi + 0.1175;
  const base = 0x979489,
    tile = 0x6e655b;
  box(g, 0, 0, -10, 27, 2.65, 20, base, "stone");
  box(g, 0, 3.88, -11, 25, 5.45, 20, 0x75241d, "wall");
  box(g, 0, 3.75, -0.46, 22.4, 5, 0.97, 0x511718);
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 3.1;
    box(g, x, 3.3, 0.08, 2.97, 3.81, 0.1, k === 3 ? 0x180f0e : 0x421616);
    for (const s of [-1, 1]) {
      box(g, x + 1.4 * s, 3.3, 0.15, 0.12, 3.81, 0.13, red);
      if (k !== 3)
        for (let i = 0; i < 6; i++)
          box(
            g,
            x + s * (0.13 + 0.21 * i),
            3.72,
            0.14,
            0.053,
            2.17,
            0.07,
            bronze,
          );
    }
    for (let j = 0; j < 3; j++)
      box(g, x, 2.62 + j * 1.08, 0.15, 2.76, 0.045, 0.055, gold);
  }
  box(g, 0, 0.36, 1.62, 24, 2, 3.5, base, "stone");
  for (let j = 0; j < 9; j++) {
    box(
      g,
      0,
      1.24 - j * 0.155,
      3.55 + j * 0.38,
      7.4,
      0.19,
      0.405,
      tile,
      "stone",
    );
    box(g, 0, 1.31 - j * 0.155, 3.74 + j * 0.38, 7.4, 0.032, 0.05, ivory);
  }
  // The entrance stairs are decorative and stay outside the mapped traffic lane.
  map.solids.line(142.6, 137.15, 166, 134.35, 1.69);
  map.solids.line(150.1, 134.6, 157.1, 133.8, 1.82);
  for (const side of [-1, 1]) {
    for (const x of [3.86, 7.43, 10.8]) {
      const X = x * side;
      cyl(g, X, 3.76, 2.65, 0.53, 5.14, 0.53, red);
      for (const Y of [1.56, 1.91, 5.45, 5.88])
        cyl(g, X, Y, 2.65, 0.66, 0.126, 0.66, gold);
      for (let j = 0; j < 4; j++)
        box(
          g,
          X,
          5.8 + 0.16 * j,
          2.65,
          0.92 + j * 0.44,
          0.16,
          0.84,
          j % 2 ? red : 0x344943,
        );
    }
    for (let j = 0; j < 10; j++) {
      const x = (4.25 + j * 0.81) * side;
      box(g, x, 1.92, 3.41, 0.32, 1.17, 0.35, base, "stone");
      ball(g, x, 2.56, 3.41, 0.33, 0.33, 0.33, base);
    }
    box(g, side * 7.8, 2.33, 3.41, 7.8, 0.16, 0.31, base, "stone");
    for (let j = 0; j < 5; j++) {
      const z = 3.45 + j * 0.83;
      box(g, side * 3.96, 1.66 - 0.33 * j, z, 0.37, 1.35, 0.42, base, "stone");
      ball(g, side * 3.96, 2.41 - 0.33 * j, z, 0.31, 0.31, 0.31, base);
    }
    rod(g, [side * 3.96, 2.25, 3.3], [side * 3.96, 0.94, 6.85], 0.23, base);
    box(g, side * 5.83, 0.55, 5.32, 1.37, 1.57, 1.38, 0x5e615d, "stone");
    for (const [x, h, z, w, t, d] of [
      [0, 1.89, 5.4, 0.98, 1.19, 1.1],
      [0, 2.53, 5.78, 1.09, 0.96, 1.07],
      [-0.2, 2.43, 6.16, 0.66, 0.39, 0.63],
      [0.33, 2.97, 5.78, 0.29, 0.32, 0.27],
      [-0.33, 2.97, 5.78, 0.29, 0.32, 0.27],
    ])
      ball(g, side * (5.83 + x), h, z, w, t, d, 0xc4c1b5, "stone");
    map.solids.post(X - 5.83 * side - 0.6, Z + 0.68 * side - 5.32, 0.87);
    lights.push(new T.Vector3(X + side * 6, y + 4, Z - 5));
  }
  box(g, 0, 6.04, 2.83, 24, 0.83, 0.62, red);
  box(g, 0, 5.57, 3.22, 6.2, 1.36, 0.23, gold);
  label(g, 14, 0, 5.57, 3.35, 6, 1.23);
  for (let j = -5; j <= 5; j++)
    if (Math.abs(j) > 1) lantern(g, j * 2.14, 5.28, 3.51, 1.25);
  for (const [w, d, Y, H] of [
    [13.55, 10.43, 6.7, 2.7],
    [8.9, 6.05, 10.26, 2.75],
  ]) {
    const roof = group(g, 0, 0, -6.02);
    curvedRoof(roof, w, d, Y, H, low);
  }
  box(g, 0, 8.73, -6, 15.85, 3.11, 11.28, red);
  for (let i = -3; i <= 3; i++) {
    box(g, i * 2.06, 9.24, -0.29, 1.97, 0.86, 0.17, 0x422d26);
    for (let j = -2; j <= 2; j++)
      box(
        g,
        i * 2.06 + j * 0.31,
        9.24,
        -0.19,
        0.082,
        0.55,
        0.06,
        gold,
        "base",
        0,
        0,
        0.56,
      );
  }
  for (const s of [-1, 1]) {
    cyl(g, s * 12.25, 4.86, 8.42, 0.13, 10.5, 0.13, ink);
    map.solids.post(X - s * 12.16 - 1, Z - 8.36 + s * 1.44, 0.14);
  }
  for (const h of [7.8, 9.87])
    wire(g, [-12.25, h, 8.42], [12.25, h, 8.42], 1.5, 14, 0.89);
}

export function shopFront(root, edge, slot, y, top, near) {
  const len = edge.len,
    [a, , b] = edge.p(len / 2, y),
    [u, , v] = edge.p(len / 2, y, 1);
  const g = group(root, a, y, b);
  g.rotation.y = Math.atan2(u - a, v - b);
  const w = len - 0.08,
    H = top - y;
  const paint = [0xd5cdb2, 0x95aba8, 0xddd2b9, 0xb49e7c, 0xd6c6be][slot % 5];
  const stripe = [0x8b3021, 0x295364, 0x39584e, 0x733f33, 0xb07b3c][slot % 5];
  box(g, 0, H / 2, 0.024, w, H, 0.06, paint, "wall");
  box(g, 0, 1.51, 0.07, w - 0.25, 3.06, 0.1, 0x252523);
  box(g, 0, 3.35, 0.18, w + 0.04, 0.85, 0.38, stripe);
  const n = Math.max(2, Math.ceil(w / 2.7));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    box(g, x, H - 1.69, 0.082, w / n - 0.26, 1.99, 0.12, ink);
    for (const k of [-1, 1])
      box(
        g,
        x + ((k * w) / n) * 0.224,
        H - 1.62,
        0.16,
        (w / n) * 0.418 - 0.095,
        1.72,
        0.07,
        i % 2 ? 0x475457 : 0x586261,
      );
    box(g, x, H - 2.74, 0.21, w / n - 0.14, 0.17, 0.37, ivory, "wall");
    box(g, x, H - 0.61, 0.23, w / n - 0.06, 0.14, 0.49, ink);
    box(
      g,
      x - (w / n) * 0.5 + 0.08,
      1.38,
      0.23,
      0.16,
      2.98,
      0.31,
      paint,
      "wall",
    );
    if (i !== Math.floor(n / 2)) {
      for (let j = 0; j < 3; j++) {
        const Y = 0.43 + j * 0.58;
        box(g, x, Y, 0.18, w / n - 0.24, 0.072, 0.225, bronze);
        if (near)
          for (let k = 0; k < 6; k++) {
            const dx = ((k - 2.5) * (w / n - 0.42)) / 6;
            box(
              g,
              x + dx,
              Y + 0.21,
              0.17,
              (w / n - 0.52) / 6,
              0.29 + (k % 3) * 0.039,
              0.13,
              [0xb59555, 0x6a5041, 0x758574, 0x98452c, 0xbab08e][
                (slot + i + j + k) % 5
              ],
            );
          }
      }
    }
  }
  for (const s of [-1, 1])
    box(g, s * (w / 2 - 0.11), H / 2, 0.22, 0.22, H, 0.42, paint, "wall");
  box(g, 0, H + 0.08, 0.08, w + 0.08, 0.22, 0.46, ivory, "stone");
  box(g, 0, H - 0.1, 0.13, w, 0.068, 0.52, stripe);
  box(g, 0, 3.06, 0.83, w, 0.095, 1.57, ink);
  for (let j = 0; j < Math.ceil(w * 2); j++) {
    const width = w / Math.ceil(w * 2);
    box(
      g,
      (j + 0.5) * width - w * 0.5,
      2.93,
      0.97,
      width,
      0.08,
      1.64,
      slot % 3 === 0 && j % 2 === 0 ? 0xd9ccb3 : stripe,
      "base",
      0.19,
    );
  }
  box(g, 0, 2.72, 1.74, w, 0.21, 0.081, stripe);
  label(g, slot, 0, 3.44, 0.39, Math.min(w - 0.29, 6.6), 0.91);
  box(g, 0, 2.71, 0.45, w * 0.59, 0.06, 0.09, 0xffdfa2, "glow");
  if (!near) return;
  for (const s of [-1, 1]) {
    rod(
      g,
      [s * (w / 2 - 0.11), 2.04, 0.15],
      [s * (w / 2 - 0.11), 2.78, 1.59],
      0.048,
      ink,
    );
    if (slot < 7) lantern(g, s * (w / 2 - 0.39), 2.43, 1.38, 0.62);
  }
  if (slot % 2) {
    box(g, w / 2 - 0.76, H - 2.42, 0.51, 1.18, 0.69, 0.52, 0xcec6ae);
    for (let j = 0; j < 6; j++)
      box(g, w / 2 - 0.74, H - 2.64 + 0.084 * j, 0.786, 0.97, 0.027, 0.05, ink);
  }
  for (let j = 0; j < 7; j++)
    box(
      g,
      w / 2 - 0.32 - j * 0.039,
      1.38,
      0.34,
      0.038,
      2.74,
      0.064,
      j % 2 ? 0x888479 : 0x4f5352,
    );
}
export function promenade(p, map, lights, x, z) {
  // Portal and water fountain plaza on the east edge of the square.
  if (Math.hypot(x - 117, z - 29) < 130) {
    const X = 116,
      Z = 28,
      Y = map.height(X, Z),
      g = group(p, X, Y, Z);
    g.rotation.y = 1.34;
    cyl(g, 0, 0.21, 0, 18, 0.66, 18, 0x8d8882, "stone");
    part(g, drum, 0, 0.59, 0, 17, 0.13, 17, 0x436c76);
    map.solids.post(X, Z, 8.93);
    for (const s of [-1, 1]) {
      const at = (i) => [
        s * 7.7 * (1 - (i / 18) ** 1.85),
        0.51 + (12.8 * i) / 18,
        0,
      ];
      for (let i = 0; i < 18; i++) {
        const a = at(i),
          b = at(i + 1);
        box(
          g,
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          0,
          1.38 - i * 0.031,
          Math.hypot(a[0] - b[0], a[1] - b[1]) + 0.14,
          1.48,
          0xe1e4e3,
          "stone",
          0,
          0,
          Math.atan2(a[0] - b[0], b[1] - a[1]),
        );
      }
      box(g, 0, 6, s * 0.81, 10.52, 4.49, 0.43, ink);
      label(g, 13, 0, 6, s * 1.04, 10.23, 3.94, s < 0 ? pi : 0);
    }
    cyl(g, 0, 11, 0, 1.52, 0.32, 1.52, 0xb3994a, "base", pi / 2);
    for (let i = 0; i < 28; i++) {
      const a = (i * tau) / 28,
        b = a + tau / 28;
      const start = [8 * Math.cos(a), 0.62, 8 * Math.sin(a)],
        end = [8 * Math.cos(b), 0.62, 8 * Math.sin(b)];
      const apex = [(start[0] + end[0]) * 0.5, 1.64, (start[2] + end[2]) * 0.5];
      rod(g, start, apex, 0.073, 0xbededb);
      rod(g, apex, end, 0.073, 0xbededb);
    }
    lights.push(new T.Vector3(X + 5, Y + 4, Z));
  }
  for (const [a, b, slot, rot] of [
    [-28.96, 56.3, 15, -0.128],
    [175.6, 110, 16, -0.37],
  ]) {
    if (Math.hypot(x - a, z - b) > 96) continue;
    const s = group(p, a, map.height(a, b), b);
    map.solids.post(a, b, 0.096);
    s.rotation.y = rot;
    cyl(s, 0, 1.78, 0, 0.116, 3.89, 0.116, ink);
    box(s, 1.07, 3.38, 0, 2.47, 0.58, 0.07, ivory);
    label(s, slot, 1.07, 3.38, 0.042, 2.39, 0.52);
    label(s, slot, 1.07, 3.38, -0.042, 2.39, 0.52, pi);
  }
  if (Math.hypot(x, z) < 138) {
    // Truncated tactile pavers on the west walk, following the old street alignment.
    for (let i = 0; i < 96; i++) {
      const z = 63 - i,
        x = -30.2 - 0.128 * z + 5.64,
        y = map.height(x, z);
      const slope = map.height(x - 0.128, z + 1) - y;
      const g = group(p, x, y + 0.023, z);
      g.rotation.set(-Math.atan(slope), -0.127, 0, "YXZ");
      box(g, 0, 0, 0, 0.41, 0.035, 0.99, 0xbc8a39);
      if (!map.eco)
        for (let j = -2; j <= 2; j++)
          part(
            g,
            "plane",
            j * 0.077,
            0.021,
            0,
            0.032,
            0.95,
            1,
            0xe3b960,
            "base",
            -pi / 2,
          );
    }
  }
}
