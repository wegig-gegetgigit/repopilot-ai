import * as T from "three";
import { box, ball, cyl, group, part, rod } from "./kit.js";
import { angkot } from "./people.js";
import { label } from "./pusat.js";

const white = 0xfff9e9,
  limestone = 0xdacfb7,
  gold = 0xce9538,
  iron = 0x21493c;
const pi = Math.PI;
const cone = new T.CylinderGeometry(0.26, 0.5, 1, 4, 1, false, pi / 4);
const cap = new T.CylinderGeometry(0.01, 0.5, 1, 12);
const round = new T.CylinderGeometry(0.5, 0.5, 1, 48);
export const gateId = 1266553553;

function tugu(root, map, lamps, near) {
  const X = 16481.68,
    Z = 33834.2,
    Y = map.height(X, Z),
    g = group(root, X, Y, Z);
  map.solids.post(X, Z, 6.7);
  part(g, round, 0, 0.07, 0, 13.7, 0.48, 13.7, limestone, "stone");
  part(g, round, 0, 0.32, 0, 13.35, 0.08, 13.35, 0x657b38, "grass");
  const step = (y, h, w, c = white) => box(g, 0, y + h / 2, 0, w, h, w, c);
  for (let i = 0; i < 5; i++)
    step(0.33 + i * 0.19, 0.19, 6.5 - i * 0.62, i % 2 ? limestone : white);
  step(1.27, 1.94, 3.54);
  for (const y of [1.32, 2.31, 3.18, 3.43, 5.85, 6.14, 6.47])
    step(y, 0.14, y > 3.3 ? 3.16 : 3.79, y === 6.14 ? gold : limestone);
  step(3.28, 3.42, 2.76);
  step(6.56, 0.18, 3.65);
  part(g, cone, 0, 9.37, 0, 3.54, 5.38, 3.54, white);
  for (let j = 0; j < 4; j++) {
    const f = group(g);
    f.rotation.y = (j * pi) / 2;
    box(f, 0, 4.72, 1.395, 1.66, 1.88, 0.08, gold);
    box(f, 0, 4.72, 1.455, 1.41, 1.61, 0.06, 0x54473a);
    box(f, 0, 4.72, 1.506, 1.13, 1.28, 0.047, limestone);
    for (let i = 0; i < 7; i++)
      box(
        f,
        0,
        5.09 - i * 0.126,
        1.54,
        0.75 - (i % 3) * 0.1,
        0.032,
        0.02,
        0x635341,
      );
    for (const s of [-1, 1]) {
      box(f, s * 1.22, 4.72, 1.45, 0.19, 2.21, 0.18, white);
      rod(f, [s * 1.21, 6.74, 1.21], [s * 0.62, 12.01, 0.62], 0.072, limestone);
      ball(f, s * 1.31, 6.93, 1.31, 0.28, 0.39, 0.28, gold);
    }
    for (let i = 0; i < 7; i++)
      box(
        f,
        0,
        7.1 + 0.75 * i,
        1.23 - 0.084 * i,
        0.16,
        0.16,
        0.065,
        gold,
        "base",
        0,
        0,
        pi / 4,
      );
    for (let i = -3; i <= 3; i++)
      box(f, i * 0.39, 6.37, 1.45, 0.16, 0.26, 0.13, gold);
    lamps.push(
      new T.Vector3(
        X + Math.sin(f.rotation.y) * 2.8,
        Y + 4,
        Z + Math.cos(f.rotation.y) * 2.8,
      ),
    );
  }
  for (let j = 0; j < 5; j++)
    step(
      12 + j * 0.13,
      0.14,
      1.72 + Math.sin((j * pi) / 4) * 0.54,
      j % 2 ? 0x835626 : gold,
    );
  cyl(g, 0, 12.82, 0, 1.2, 0.39, 1.2, white);
  ball(g, 0, 13.1, 0, 0.78, 0.59, 0.78, gold);
  part(g, cap, 0, 14.1, 0, 0.53, 2.25, 0.53, 0xe4b551);
  const count = 24;
  for (let j = 0; j < count; j++) {
    const f = group(g);
    f.rotation.y = (2 * pi * j) / count;
    box(f, 0, 0.94, 6.48, 1.74, 0.086, 0.1, iron);
    box(f, 0, 0.42, 6.48, 1.74, 0.08, 0.11, iron);
    for (let i = 0; i < (near ? 6 : 2); i++) {
      const dx = (i / (near ? 6 : 2) - 0.5) * 1.71;
      box(f, dx, 0.8, 6.48, i ? 0.038 : 0.093, 1.08, 0.055, iron);
      if (near || !i) ball(f, dx, 1.32, 6.48, 0.09, 0.21, 0.09, gold);
    }
  }
}

function fort(root, map, lamps) {
  const X = 16332.4,
    Z = 35751.6,
    Y = map.height(X, Z),
    g = group(root, X, Y, Z);
  g.rotation.y = -pi / 2 + 0.026;
  const local = (x, z) => [
    X + x * Math.cos(g.rotation.y) + z * Math.sin(g.rotation.y),
    Z - x * Math.sin(g.rotation.y) + z * Math.cos(g.rotation.y),
  ];
  const wall = (x, y, z, w, h, d, col = limestone) =>
    box(g, x, y, z, w, h, d, col);
  // Pilasters, skirting and the flag at the west approach.
  cyl(g, -9, 6, 2, 0.081, 12, 0.081, 0x919995);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 9; i++)
      box(
        g,
        -9 - 0.32 * i,
        11.51 - 0.73 * j - 0.048 * i,
        2 + 0.25 * Math.sin(0.76 * i),
        0.35,
        0.76,
        0.09,
        j ? white : 0xcb2c22,
      );
  wall(0, 4.21, -0.1, 12.6, 8.48, 7.2);
  for (let i = 0; i < 2; i++) {
    const shape = new T.CylinderGeometry(
      i ? 0.045 : 0.32,
      0.5,
      1,
      4,
      1,
      false,
      pi / 4,
    );
    part(
      g,
      shape,
      0,
      9.56 + i * 2.05,
      0,
      i ? 12.5 : 20,
      i ? 1.75 : 2.62,
      i ? 7.2 : 13.5,
      0x5b4438,
      "roof",
    );
  }
  box(g, 0, 6.66, 3.95, 8.86, 1.13, 1.8, white);
  label(g, 18, 0, 6.68, 4.87, 5.22, 0.89);
  for (const s of [-1, 1]) {
    wall(s * 12.31, 2.22, 0, 12.13, 4.75, 2.03);
    wall(s * 12.31, 0.37, 1.05, 12.27, 0.9, 0.15, 0x887f6d);
    wall(s * 12.31, 4.36, 1.03, 12.21, 0.13, 0.27, white);
    for (let a = 6; a <= 18; a += 4) {
      wall(s * a, 2.43, 1.24, 0.86, 5.32, 0.59);
      wall(s * a, 5.12, 1.24, 1.11, 0.21, 0.81, white);
    }
    wall(s * 12.31, 4.63, 0, 12.33, 0.23, 2.27, white);
    map.solids.line(...local(s * 6, 0), ...local(s * 18, 0), 1.06);
    for (const a of [2.98, 4.04]) {
      wall(s * a, 3, 4.07, 0.65, 6.04, 1.23, white);
      for (const y of [0.49, 5.83]) wall(s * a, y, 4.07, 0.88, 0.46, 1.46);
    }
    box(
      g,
      s * 2.22,
      7.77,
      4.42,
      4.64,
      0.27,
      0.95,
      white,
      "base",
      0,
      0,
      -s * 0.238,
    );
    for (let j = 0; j < 5; j++) {
      const z = 5.8 + j * 3.82;
      const [a, b] = local(s * 3.82, z),
        y = map.height(a, b) - Y;
      wall(s * 3.82, y + 0.68, z, 0.72, 1.54, 0.72, white);
      wall(s * 3.82, y + 1.49, z, 0.91, 0.16, 0.91);
      wall(s * 3.82, y + 1.62, z, 0.71, 0.13, 0.71, white);
      if (j < 4)
        for (const h of [0.31, 1.13])
          wall(s * 3.82, y + h, z + 1.91, 0.41, 0.24, 3.84, white);
      if (j % 2 === 0) lamps.push(new T.Vector3(a, Y + y + 2, b));
    }
    map.solids.line(...local(s * 3.82, 5.7), ...local(s * 3.82, 21.2), 0.38);
  }
  box(g, 0, 1.82, 3.59, 4.23, 3.94, 0.14, 0x1d1b16);
  cyl(g, 0, 3.74, 3.59, 4.21, 0.15, 2.46, 0x1d1b16, "base", pi / 2);
  for (let j = -9; j <= 9; j++)
    box(g, j * 0.217, 2.19, 3.71, 0.059, 4.68, 0.06, 0x554938);
  for (const y of [0.51, 2.4, 3.79])
    box(g, 0, y, 3.74, 4.21, 0.081, 0.06, 0x756451);
  map.aprons.push(
    [
      [-4, 4],
      [4, 4],
      [4, 42],
      [-4, 42],
    ].map(([x, z]) => {
      const [a, b] = local(x, z);
      return [a, 0, b];
    }),
  );
  map.solids.line(...local(-4.46, 4.29), ...local(4.46, 4.29), 0.41);
}

function roadName(g, map, x, z, angle, slot) {
  const y = map.height(x, z),
    p = group(g, x, y, z);
  p.rotation.y = angle;
  cyl(p, 0, 1.9, 0, 0.106, 3.85, 0.106, iron);
  for (const h of [0.21, 0.52, 2.9, 3.71])
    cyl(p, 0, h, 0, 0.21, 0.083, 0.21, gold);
  ball(p, 0, 3.94, 0, 0.2, 0.26, 0.2, gold);
  box(p, 1.36, 3.29, 0, 2.93, 0.79, 0.1, iron);
  for (const s of [-1, 1])
    label(p, slot, 1.36, 3.29, s * 0.065, 2.87, 0.72, s < 0 ? pi : 0);
  rod(p, [0, 2.24, 0], [0.95, 2.95, 0], 0.049, iron);
  map.solids.post(x, z, 0.11);
}
function terminal(root, map, x, z, yaw, side) {
  const Y = map.height(x, z),
    g = group(root, x, Y, z);
  g.rotation.y = yaw;
  // Marked waiting bay and a corrugated platform roof.
  const local = (a, b) => [
    x + Math.cos(yaw) * a + Math.sin(yaw) * b,
    z + Math.cos(yaw) * b - Math.sin(yaw) * a,
  ];
  for (const a of [-4, 0, 4]) {
    cyl(g, a, 1.52, 0, 0.11, 3.16, 0.11, iron);
    cyl(g, a, 0.39, 0, 0.29, 0.81, 0.29, limestone);
    rod(g, [a, 2.36, 0], [a, 3.09, 1.04], 0.071, iron);
    map.solids.post(...local(a, 0), 0.18);
  }
  box(g, 0, 3.04, 0, 9.1, 0.17, 2.89, iron);
  for (let i = -18; i <= 18; i++)
    box(g, i * 0.245, 3.17, 0, 0.082, 0.1, 2.86, 0x69888b);
  box(g, 0, 2.77, 1.34, 9, 0.42, 0.17, 0x17806c);
  for (let i = -1; i <= 1; i++) {
    box(g, i * 2.9, 2.75, 1.44, 2.31, 0.056, 0.08, 0xffd288, "glow");
  }
  for (const s of [-1, 1]) {
    const a = s * 2;
    for (const i of [-1, 1])
      box(g, a + i * 1.26, 0.24, 0.6, 0.12, 0.52, 0.5, iron);
    for (let i = 0; i < 4; i++)
      box(g, a, 0.51, 0.4 + i * 0.141, 2.88, 0.09, 0.13, 0x875237, "wood");
    map.solids.line(...local(a - 1.4, 0.6), ...local(a + 1.4, 0.6), 0.29);
  }
  const [X, Z] = local(side * 1.8, 3.84);
  const v = angkot(root);
  v.position.set(X, map.height(X, Z), Z);
  v.rotation.y = yaw + pi / 2;
  map.solids.line(
    ...local(side * 1.8 - 1.24, 3.84),
    ...local(side * 1.8 + 1.24, 3.84),
    0.92,
  );
}
export function landmarks(root, map, lamps, x, z, low) {
  const radius = low ? 155 : 235;
  if (Math.hypot(x - 7257, z - 11321) < (low ? 73 : 105))
    terminal(root, map, 7257, 11321, pi - 0.225, 1);
  if (Math.hypot(x - 15879, z - 29900) < (low ? 73 : 105))
    terminal(root, map, 15879, 29900, -0.21, -1);
  if (Math.hypot(x - 16481.68, z - 33834.2) < radius)
    tugu(root, map, lamps, Math.hypot(x - 16481.68, z - 33834.2) < 67);
  if (Math.hypot(x - 16332, z - 35752) < radius) fort(root, map, lamps);
  for (const row of [
    [16337.14, 34936.3, -0.2, 19],
    [16470.9, 33845.7, -1.24, 20],
    [11766, 18769, -1.77, 21],
    [7240, 11317, 0.2, 22],
    [15870, 29908, 0.23, 23],
  ]) {
    if (Math.hypot(row[0] - x, row[1] - z) < radius)
      roadName(root, map, ...row);
  }
}
