import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { paint, box, ball, cyl, part, rod, group, bake } from "./kit.js";
const rubber = 0x16191c,
  metal = 0xa9aaa5;
function sewn(parent, profile, x, z, depth, color, key = "base") {
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    18,
  );
  return part(parent, geo, x, 0, z, 1, 1, depth, color, key);
}
export function person(scene, jacket = 0x9a9e78, variant = 0) {
  const resident = variant >= 20 && variant < 32 ? variant - 20 : -1;
  const skin = [0xb67950, 0xa7653e, 0xd8996c, 0xb6764f, 0xc58657, 0x905735][
      variant % 6
    ],
    pants = [
      0x636b72, 0x424a4b, 0x474039, 0x79796b, 0x313443, 0x6b5941, 0x3a454c,
    ][variant % 7],
    hair = resident === 4 ? 0x82786b : variant % 4 === 3 ? 0x3c281e : 0x211d19;
  const body = group(scene),
    torso = group(body, 0, 0.91, 0);
  const coat = group(torso);
  sewn(
    coat,
    [
      [0.02, -0.11],
      [0.205, -0.1],
      [0.215, -0.04],
      [0.196, 0.015],
      [0.206, 0.043],
      [0.187, 0.068],
      [0.198, 0.093],
      [0.182, 0.12],
      [0.205, 0.32],
      [0.24, 0.47],
      [0.22, 0.535],
      [0.1, 0.59],
      [0.092, 0.64],
      [0, 0.64],
    ],
    0,
    0,
    0.64,
    jacket,
    "cloth",
  );
  cyl(coat, 0, 0.605, 0, 0.16, 0.18, 0.16, skin, "skin");
  const neck = group(torso, 0, 0.61, 0);
  const head = group(neck, 0, -0.61, 0);
  sewn(
    head,
    [
      [0.02, 0.603],
      [0.071, 0.618],
      [0.09, 0.66],
      [0.108, 0.714],
      [0.107, 0.784],
      [0.096, 0.834],
      [0.045, 0.868],
      [0, 0.876],
    ],
    0,
    -0.022,
    1.13,
    skin,
    "skin",
  );
  sewn(
    head,
    [
      [0.045, 0.685],
      [0.093, 0.726],
      [0.116, 0.785],
      [0.119, 0.831],
      [0.098, 0.866],
      [0.05, 0.896],
      [0, 0.9],
    ],
    0,
    0.025,
    1.07,
    hair,
    "hair",
  );
  if (!variant) {
    // Tapered nape and swept, overlapping locks break up the straight hairline.
    ball(head, 0, 0.766, 0.074, 0.216, 0.209, 0.155, hair, "hair");
    for (let j = -7; j <= 7; j++) {
      const f = j / 7;
      ball(
        head,
        f * 0.104,
        0.77 + 0.036 * Math.abs(f),
        0.134 - 0.064 * f * f,
        0.033,
        0.151 - 0.043 * Math.abs(f),
        0.036,
        j % 3 ? hair : 0x30251d,
        "hair",
        -0.13,
        0.18,
        0.16,
      );
    }
  }
  for (let i = 0; i < 22; i++) {
    const phi = i * 2.4;
    ball(
      head,
      0.079 * Math.cos(phi),
      0.84 + 0.015 * Math.sin(i * 3),
      0.074 * Math.sin(phi) + 0.015,
      0.094,
      0.093,
      0.114,
      hair,
      "hair",
    );
  }
  ball(head, 0, 0.666, -0.122, 0.059, 0.008, 0.009, 0x794135);
  for (const s of [-1, 1]) {
    ball(head, s * 0.112, 0.73, -0.01, 0.029, 0.072, 0.048, skin, "skin");
    ball(head, s * 0.043, 0.777, -0.126, 0.054, 0.012, 0.01, 0x33281e);
    ball(head, s * 0.045, 0.76, -0.126, 0.035, 0.012, 0.01, 0x241c19);
  }
  ball(head, 0, 0.72, -0.133, 0.04, 0.052, 0.037, skin, "skin");
  cyl(head, 0, 0.586, 0, 0.237, 0.065, 0.226, 0x474838);
  // Individual silhouettes and accessories distinguish passers-by.
  if (variant) {
    body.scale.set(
      1 + ((variant % 3) - 1) * 0.07,
      0.93 + 0.035 * (variant % 5),
      1,
    );
    const scarf =
      resident === 1 ||
      resident === 7 ||
      resident === 9 ||
      variant === 11 ||
      variant === 15;
    const cap = [0, 2, 6, 10].includes(resident) || variant === 7;
    const longHair = resident === 3 || resident === 5 || resident === 11;
    if (scarf) {
      const cloth =
        resident === 1 ? 0x956052 : resident === 7 ? 0x344457 : 0xd2bc99;
      ball(head, 0, 0.796, 0.047, 0.306, 0.312, 0.287, cloth);
      for (const s of [-1, 1])
        ball(
          head,
          0.108 * s,
          0.699,
          -0.03,
          0.078,
          0.268,
          0.202,
          cloth,
          "base",
          0.17,
        );
      sewn(
        coat,
        [
          [0.093, 0.434],
          [0.219, 0.481],
          [0.196, 0.516],
          [0.147, 0.617],
          [0.137, 0.744],
        ],
        0,
        0.016,
        0.88,
        cloth,
      );
      ball(coat, 0, 0.477, 0.115, 0.31, 0.28, 0.099, cloth);
    } else if (resident === 8) {
      part(
        head,
        new T.ConeGeometry(0.34, 0.177, 24),
        0,
        0.919,
        0,
        1,
        1,
        1,
        0xcfaa64,
      );
      cyl(head, 0, 0.833, 0, 0.68, 0.019, 0.68, 0x836034);
    } else if (cap || (resident < 0 && variant % 3 === 1)) {
      const color =
        resident === 10 ? 0xe3ac26 : resident === 2 ? 0x8a3128 : 0x303638;
      ball(head, 0, 0.866, 0, 0.282, 0.152, 0.297, color);
      box(head, 0, 0.842, -0.133, 0.23, 0.018, 0.188, color);
      box(head, 0, 0.878, -0.138, 0.075, 0.036, 0.013, 0xe7dbc2);
    } else if (longHair || (resident < 0 && variant % 3 === 2)) {
      ball(head, 0, 0.695, 0.106, 0.249, 0.369, 0.174, hair);
      ball(head, 0, 0.546, 0.159, 0.139, 0.242, 0.114, hair, "hair", -0.18);
      cyl(head, 0, 0.628, 0.161, 0.114, 0.028, 0.117, 0xb39267);
    }
    if ([4, 5, 7, 11].includes(resident)) {
      for (const s of [-1, 1]) {
        part(
          head,
          "ring",
          s * 0.048,
          0.76,
          -0.143,
          0.083,
          0.057,
          0.063,
          0x252120,
        );
        rod(
          head,
          [s * 0.089, 0.76, -0.136],
          [s * 0.109, 0.769, -0.009],
          0.008,
          0x393731,
        );
      }
      box(head, 0, 0.762, -0.146, 0.027, 0.008, 0.009, 0x493732);
    }
    if (resident === 0 || resident === 10) {
      for (const h of [0.12, 0.205])
        cyl(coat, 0, h, 0, 0.412, 0.041, 0.271, 0xe2e8ad);
      for (const s of [-1, 1])
        box(coat, s * 0.122, 0.369, 0.111, 0.045, 0.361, 0.043, 0xd6e4b1);
    } else if (resident === 2) {
      panel(coat, 0, 0.244, 0.229, 0.424, 0.47, 0.271, 0.043, 0x732f29);
      box(coat, 0, 0.315, 0.369, 0.399, 0.056, 0.013, 0xe4ceac);
      box(coat, 0, 0.197, 0.373, 0.182, 0.081, 0.018, 0xc7a976);
    } else if (resident === 5) {
      for (const s of [-1, 1])
        rod(
          coat,
          [s * 0.122, 0.55, -0.081],
          [s * 0.062, 0.267, -0.166],
          0.015,
          0x292421,
        );
      box(coat, 0, 0.253, -0.172, 0.175, 0.114, 0.093, 0x252427);
      cyl(
        coat,
        0,
        0.253,
        -0.235,
        0.084,
        0.073,
        0.084,
        0x464440,
        "base",
        Math.PI / 2,
      );
    } else if (resident === 3 || (variant >= 10 && variant <= 19)) {
      box(coat, 0, 0.188, -0.128, 0.318, 0.503, 0.036, 0x453c34);
      box(coat, 0, 0.134, -0.151, 0.235, 0.119, 0.015, 0x6d5844);
      for (const s of [-1, 1])
        rod(
          coat,
          [s * 0.119, 0.411, -0.139],
          [s * 0.112, 0.551, -0.064],
          0.031,
          0x554138,
        );
    } else if (resident === 4) {
      cyl(head, 0, 0.887, 0.003, 0.24, 0.099, 0.263, 0x1e2123);
      ball(head, 0, 0.687, -0.129, 0.099, 0.021, 0.017, hair);
    } else if (
      resident === 6 ||
      resident === 11 ||
      (resident < 0 && variant % 2 === 0)
    ) {
      box(coat, 0, 0.28, 0.17, 0.33, 0.42, 0.16, 0x343938);
      box(coat, 0, 0.2, 0.257, 0.31, 0.18, 0.054, 0x715d4a);
      for (const side of [-1, 1])
        box(coat, side * 0.15, 0.36, -0.11, 0.055, 0.39, 0.04, 0x332f28);
    }
  } else {
    box(
      coat,
      0,
      0.38,
      0.135,
      0.053,
      0.55,
      0.027,
      0x493124,
      "base",
      0,
      0,
      -0.64,
    );
    const bag = group(coat, -0.103, 0.144, 0.168);
    bag.rotation.set(0, -0.28, 0.14);
    panel(bag, 0, 0, 0, 0.318, 0.281, 0.134, 0.038, 0x483427);
    panel(bag, 0, 0.051, 0.066, 0.311, 0.151, 0.043, 0.019, 0x604630);
    for (const dx of [-0.137, 0.137])
      rod(bag, [dx, -0.1, 0.062], [dx, 0.1, 0.062], 0.008, 0x856443);
    box(coat, -0.116, 0.12, 0.25, 0.043, 0.046, 0.015, 0xad9366);
    for (const s of [-1, 1]) {
      box(
        coat,
        -0.116 + s * 0.096,
        0.149,
        0.253 + s * 0.028,
        0.027,
        0.136,
        0.011,
        0x39281e,
        "base",
        0,
        -0.28,
        0.14,
      );
      box(
        coat,
        -0.116 + s * 0.096,
        0.149,
        0.261 + s * 0.028,
        0.035,
        0.023,
        0.014,
        0xb09869,
        "base",
        0,
        -0.28,
        0.14,
      );
    }
    box(
      coat,
      0.082,
      0.495,
      0.154,
      0.056,
      0.037,
      0.018,
      0x897863,
      "base",
      0,
      0,
      -0.64,
    );
  }
  if (variant === 7) {
    box(coat, 0, 0.373, 0.139, 0.32, 0.1, 0.027, 0x222928);
    box(coat, 0, 0.38, 0.157, 0.285, 0.03, 0.015, 0xffda6a, "glow");
    for (const s of [-1, 1])
      box(coat, s * 0.226, 0.45, 0, 0.157, 0.078, 0.19, 0xe1bb46);
  }
  if (!variant) {
    for (const s of [-1, 1]) {
      rod(
        coat,
        [s * 0.05, 0.6, -0.11],
        [s * 0.134, 0.52, -0.105],
        0.044,
        0x545b41,
      );
      box(coat, s * 0.114, 0.38, -0.113, 0.132, 0.128, 0.025, 0x55583f);
      box(coat, s * 0.114, 0.442, -0.133, 0.138, 0.038, 0.014, 0x424732);
      rod(coat, [0, 0.42, 0.145], [s * 0.201, 0.464, 0.075], 0.009, 0x333b2e);
      rod(
        coat,
        [s * 0.16, 0.34, 0.082],
        [s * 0.15, 0.035, 0.09],
        0.008,
        0x404834,
      );
    }
    rod(coat, [0, 0.554, -0.128], [0, -0.08, -0.131], 0.018, 0x303123);
    for (let i = 0; i < 6; i++)
      ball(
        coat,
        0.014,
        0.12 + i * 0.071,
        -0.141,
        0.014,
        0.014,
        0.013,
        0x9d8054,
      );
  }
  if (!variant) {
    // Collar, yoke seams, zipper and leather piping on the satchel.
    for (const sign of [-1, 1]) {
      rod(
        coat,
        [0, 0.565, 0.094],
        [sign * 0.168, 0.525, 0.076],
        0.029,
        0x475132,
      );
      rod(
        coat,
        [0, 0.442, 0.14],
        [sign * 0.183, 0.477, 0.093],
        0.009,
        0xb2a579,
      );
      rod(
        coat,
        [-0.26, 0.19, 0.202],
        [-0.26, 0.19 + sign * 0.061, 0.202],
        0.006,
        0xc79763,
      );
      if (sign === 1)
        for (let j = 0; j < 17; j++) {
          const f = j / 16;
          ball(
            coat,
            -0.257 + 0.286 * f,
            0.258 + 0.039 * (f - 0.5),
            0.206 + 0.083 * f,
            0.011,
            0.003,
            0.004,
            0xd3b082,
          );
        }
    }
    rod(coat, [-0.26, 0.105, 0.208], [0.02, 0.14, 0.288], 0.009, 0xb8885f);
  }
  if (!variant) {
    // Folds and topstitching across the moving jacket, with a split back vent.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const y = 0.019 + j * 0.052;
        rod(
          coat,
          [side * 0.169, y, 0.073],
          [side * 0.067, y + 0.019 * Math.sin(2 * j), 0.122],
          0.009,
          j % 2 ? 0x485039 : 0x333d2e,
        );
      }
      box(coat, side * 0.084, -0.074, 0.118, 0.154, 0.044, 0.014, 0x343d2e);
    }
  }
  bake(coat);
  bake(head);
  const helmet = group(torso, 0, 0.8, 0);
  const enamel = [0x20252a, 0x833635, 0xddd9cb, 0x283746, 0x284736, 0x443939][
    variant % 6
  ];
  ball(helmet, 0, -0.015, 0, 0.342, 0.346, 0.356, enamel);
  for (const s of [-1, 1])
    rod(
      helmet,
      [s * 0.065, 0.122, 0.083],
      [s * 0.061, 0.074, 0.134],
      0.016,
      0x171a1d,
    );
  cyl(helmet, 0, -0.094, 0, 0.323, 0.021, 0.339, rubber);
  ball(helmet, 0, -0.017, -0.093, 0.338, 0.175, 0.272, 0x465662);
  box(helmet, 0, -0.06, 0.17, 0.1, 0.025, 0.012, metal);
  for (const side of [-1, 1]) {
    ball(helmet, side * 0.165, -0.016, -0.02, 0.022, 0.047, 0.045, metal);
    rod(
      helmet,
      [side * 0.132, -0.063, -0.055],
      [side * 0.052, -0.204, 0.011],
      0.017,
      rubber,
    );
  }
  bake(helmet);
  const legs = [];
  for (const s of [-1, 1]) {
    const arm = group(torso, s * 0.226, 0.482, 0),
      fore = group(arm, 0, -0.302, 0);
    const sleeve = group(arm);
    sewn(
      sleeve,
      [
        [0, -0.33],
        [0.071, -0.321],
        [0.082, -0.291],
        [0.075, -0.265],
        [0.079, -0.245],
        [0.087, -0.07],
        [0.087, 0],
        [0.052, 0.052],
        [0, 0.067],
      ],
      0,
      0,
      1,
      jacket,
      "cloth",
    );
    bake(sleeve);
    cyl(fore, 0, -0.04, 0, 0.156, 0.12, 0.16, jacket, "cloth");
    cyl(fore, 0, -0.095, 0, 0.164, 0.058, 0.17, 0x424637);
    sewn(
      fore,
      [
        [0.038, -0.286],
        [0.059, -0.13],
        [0.055, -0.08],
      ],
      0,
      0,
      1,
      skin,
    );
    ball(fore, 0, -0.318, -0.012, 0.082, 0.14, 0.095, skin);
    bake(fore);
    const leg = group(body, s * 0.106, 0.895, 0),
      shin = group(leg, 0, -0.416, 0);
    sewn(
      leg,
      [
        [0.072, -0.45],
        [0.091, -0.391],
        [0.103, -0.185],
        [0.112, -0.06],
        [0.104, 0.041],
        [0, 0.06],
      ],
      0,
      0,
      1.05,
      pants,
      "cloth",
    );
    sewn(
      shin,
      [
        [0.066, -0.392],
        [0.062, -0.323],
        [0.079, -0.139],
        [0.086, 0],
        [0.062, 0.056],
      ],
      0,
      0,
      1.07,
      pants,
      "cloth",
    );
    const shoe = group(shin, 0, -0.4, 0);
    ball(shoe, 0, 0, -0.058, 0.155, 0.138, 0.284, 0x362f28);
    ball(shoe, 0, -0.048, -0.06, 0.159, 0.061, 0.292, 0xc1b49c);
    shin.remove(shoe);
    bake(shin);
    shin.add(bake(shoe));
    legs.push({ arm, fore, leg, shin, shoe, s });
  }
  function pose(
    t = 0,
    move = 0,
    ride = false,
    hit = 0,
    side = 1,
    gesture = "",
    weight = 0,
    age = t * 0.2,
  ) {
    helmet.visible = ride;
    head.visible = !ride;
    neck.rotation.y = gesture
      ? 0.064 * Math.sin(age * 5)
      : 0.12 * Math.sin(age * 1.17 + variant * 3.2) +
        0.055 * Math.cos(t) * move;
    neck.rotation.x =
      0.064 * Math.sin(age * 2.23 + variant) +
      0.13 * hit +
      (gesture === "wave" ? 0.093 * Math.sin(age * 7) : 0);
    neck.rotation.z = 0.038 * Math.sin(age * 1.4 + variant);

    const run = T.MathUtils.smoothstep(move, 0.64, 1);
    const rise =
      0.024 * Math.cos(2 * t) * move + 0.025 * run * Math.sin(2 * t - 0.6);
    torso.rotation.x = ride ? -0.17 : -0.072 * move - 0.18 * run;
    const breathe = Math.sin(age * 2.5) * (1 - move);
    torso.rotation.y = 0.125 * Math.sin(t) * move + 0.021 * breathe;
    torso.rotation.x += 0.012 * breathe;
    torso.position.x = ride ? 0 : Math.cos(t) * 0.024 * move;
    torso.position.y = ride ? 0.875 : 0.915 + rise;
    torso.rotation.z = hit * side * (ride ? 0.19 : 0.38);
    torso.rotation.x += hit * (ride ? -0.32 : 0.53);
    torso.position.y -= hit * (ride ? 0.04 : 0.18);
    torso.position.y += 0.006 * breathe;
    torso.rotation.z += ride ? 0 : 0.036 * Math.sin(t + 0.6) * move;
    // Shift weight onto one foot at rest, then ease back into the gait.
    const settle = ride ? 0 : (1 - move) * (1 - hit);
    const sway = Math.sin(age * 0.76 + variant * 1.32) * settle;
    torso.position.x += sway * 0.028;
    torso.rotation.z -= sway * 0.039;
    torso.rotation.y += settle * 0.035 * Math.sin(age * 0.94 + variant);
    const punch = gesture === "jabR" ? 1 : gesture === "jabL" ? -1 : 0;
    if (punch && !ride) {
      torso.rotation.y += punch * weight * 0.54;
      torso.rotation.x -= weight * 0.17;
      neck.rotation.y -= punch * weight * 0.45;
      torso.position.y -= 0.063 * weight;
    }
    for (const { arm, fore, leg, shin, shoe, s } of legs) {
      const a = (Math.sin(t) + 0.08 * Math.sin(2 * t + 0.35)) * s * move;
      leg.position.y = ride ? 0.84 : 0.895 + rise;
      leg.position.x = s * (ride ? 0.168 : 0.106);
      leg.rotation.x = ride ? 1.43 : 0.16 * move + (0.63 + 0.13 * run) * a;
      shin.rotation.x = ride
        ? -1.36
        : -0.05 -
          (0.95 + 0.34 * run) * Math.max(0, Math.cos(t - 0.32) * s) * move;
      shoe.rotation.x = ride
        ? 0.12
        : -(leg.rotation.x + shin.rotation.x) * 0.78 -
          0.38 * Math.max(0, Math.cos(t + 0.55) * s) * move;
      leg.rotation.y = ride ? 0 : s * 0.07 - 0.085 * Math.sin(t) * move;
      arm.rotation.x = ride
        ? 0.75
        : -0.14 - 0.09 * run - (0.57 + 0.25 * run) * a;
      arm.rotation.z =
        s *
        (0.093 +
          0.032 * settle +
          0.024 * Math.sin(age * 1.23 + s + variant) * settle);
      leg.position.z = settle * s * 0.054;
      arm.rotation.x += s * sway * 0.093;
      fore.rotation.x = ride
        ? 1.1
        : 0.38 +
          0.46 * move +
          0.36 * run +
          0.16 * a +
          0.057 * Math.sin(age * 1.84 + s) +
          settle * (0.11 + s * sway * 0.095);
      if (!ride)
        arm.rotation.x +=
          0.045 * Math.sin(age * 1.9 + s + variant) * (1 - move);
      if (ride && gesture === "passenger") {
        arm.rotation.x = 0.46;
        fore.rotation.x = 0.86;
        leg.rotation.x = 1.09;
        shin.rotation.x = -1.16;
        leg.position.x = s * 0.216;
      }
      if (punch && !ride) {
        arm.rotation.x +=
          weight * ((s === punch ? 1.34 : 0.29) - arm.rotation.x);
        arm.rotation.z += weight * s * 0.17;
        fore.rotation.x +=
          weight * ((s === punch ? 0.15 : 1.77) - fore.rotation.x);
        leg.rotation.x += weight * (s === punch ? -0.26 : 0.27);
        shin.rotation.x -= weight * 0.21;
      } else if (gesture && !ride && (s === -1 || gesture === "hands")) {
        arm.rotation.x +=
          (gesture === "hands" ? 1.67 : gesture === "wave" ? 1.24 : 1.5) *
          weight;
        arm.rotation.z +=
          s *
          (gesture === "hands" ? 0.89 : gesture === "wave" ? 0.55 : 0.18) *
          weight;
        fore.rotation.x +=
          weight *
          (gesture === "wave"
            ? 1.39 + 0.37 * Math.sin(t + age * 11)
            : gesture === "hands"
              ? 1.07
              : 0.11);
      }
      if (hit && !ride) {
        arm.rotation.z += s * hit * 1.06;
        arm.rotation.x += hit * (s === side ? 1.35 : 0.75);
        fore.rotation.x += hit * 0.82;
        leg.rotation.x += hit * 0.76;
        shin.rotation.x -= hit * 1.03;
        leg.position.y -= hit * 0.16;
      }
    }
  }
  pose();
  return { body, pose, resident, torso, neck, legs };
}
// A shared atlas keeps the glass, route placard and plates in one batch per vehicle.
let markings;
function decal(parent, x, y, z, w, h, row, ry = 0) {
  if (!markings) {
    const map = paint(512, 512, (c) => {
      c.textAlign = "center";
      const glass = c.createLinearGradient(0, 0, 0, 256);
      glass.addColorStop(0, "#758e96");
      glass.addColorStop(0.47, "#455760");
      glass.addColorStop(0.69, "#223537");
      glass.addColorStop(1, "#101e26");
      c.fillStyle = glass;
      c.fillRect(0, 0, 512, 256);
      c.fillStyle = "#14232790";
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.roundRect(20 + j * 169, 148, 130, 86, 25);
        c.fill();
      }
      for (let i = 0; i < 200; i++) {
        const a = i * 2.4,
          r = 90 * Math.sin(i);
        c.beginPath();
        c.fillStyle = "#192b2d30";
        c.arc(
          (i % 2) * 500 + r * Math.cos(a),
          66 + r * Math.sin(a),
          18,
          0,
          2 * Math.PI,
        );
        c.fill();
      }
      c.fillStyle = "#e0c67077";
      for (let i = 1; i < 12; i++) c.fillRect(0, 20 * i, 512, 1);
      c.fillStyle = "#f3edd9";
      c.font = "bold 31px sans-serif";
      c.fillText("ANGKUTAN KOTA", 256, 49);
      c.fillStyle = "#f2b840";
      c.fillRect(18, 59, 86, 77);
      c.fillStyle = "#171b1b";
      c.font = "900 62px sans-serif";
      c.fillText("04", 61, 120);
      for (let j = 0; j < 2; j++) {
        c.fillStyle = j ? "#181d1c" : "#efb83a";
        c.fillRect(0, 256 + j * 128, 512, 128);
        c.fillStyle = j ? "#ede9de" : "#171915";
        c.font = "bold 86px monospace";
        c.fillText(j ? "AA 3162 KH" : "AA 1084 J", 256, 339 + j * 128, 480);
        c.font = "bold 30px sans-serif";
        c.fillText("09 • 29", 256, 375 + j * 128);
      }
    });
    map.anisotropy = 4;
    markings = new T.MeshLambertMaterial({ map });
  }
  const patch = part(
    parent,
    "plane",
    x,
    y,
    z,
    w,
    h,
    1,
    0xffffff,
    "base",
    0,
    ry,
  );
  patch.material = markings;
  const uv = patch.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setY(i, [0.505, 0.255, 0.005][row] + uv.getY(i) * (row ? 0.24 : 0.49));
}
function panel(parent, x, y, z, w, h, d, r, color) {
  const shape = new RoundedBoxGeometry(w, h, d, 2, r);
  return part(parent, shape, x, y, z, 1, 1, 1, color);
}
export function scooter(scene, color = 0x243239) {
  const p = group(scene);
  for (const z of [-0.695, 0.62]) {
    part(
      p,
      "tyre",
      0,
      0.298,
      z,
      0.593,
      0.593,
      0.85,
      rubber,
      "base",
      0,
      Math.PI / 2,
    );
    cyl(
      p,
      0,
      0.298,
      z,
      0.346,
      0.125,
      0.346,
      0x565a5a,
      "base",
      0,
      0,
      Math.PI / 2,
    );
    for (const s of [-1, 1])
      rod(p, [s * 0.092, 0.29, z], [s * 0.102, 0.62, z + 0.1], 0.046, metal);
  }
  ball(p, 0, 0.51, 0.22, 0.492, 0.45, 1.17, color);
  ball(p, 0, 0.69, 0.3, 0.478, 0.221, 1.09, rubber);
  for (const s of [-1, 1]) {
    rod(
      p,
      [s * 0.189, 0.385, 0.13],
      [s * 0.223, 0.547, 0.578],
      0.035,
      0x464b4b,
    );
    rod(p, [s * 0.237, 0.542, 0.279], [s * 0.173, 0.55, 0.667], 0.018, metal);
    rod(
      p,
      [s * 0.21, 0.44, -0.498],
      [s * 0.17, 0.858, -0.596],
      0.031,
      0x2b3033,
    );
    ball(
      p,
      s * 0.173,
      0.715,
      -0.661,
      0.059,
      0.172,
      0.035,
      0xf3bd72,
      "base",
      0.26,
    );
    for (let i = 0; i < 3; i++)
      rod(
        p,
        [s * 0.092, 0.766 - i * 0.035, -0.672],
        [s * 0.141, 0.741 - i * 0.035, -0.671],
        0.018,
        0x222526,
      );
  }
  ball(p, 0, 0.61, -0.516, 0.495, 0.735, 0.312, color, "base", 0.24);
  box(p, 0, 0.295, -0.24, 0.434, 0.074, 0.63, rubber);
  cyl(p, 0.215, 0.32, 0.49, 0.136, 0.584, 0.136, metal, "base", Math.PI / 2);
  box(p, 0, 0.58, 0.79, 0.34, 0.086, 0.06, 0xff3a19, "glow");
  box(p, 0, 0.44, 0.806, 0.275, 0.117, 0.02, 0x15171c);
  decal(p, 0, 0.445, 0.819, 0.26, 0.091, 2);
  rod(p, [0.08, 0.3, 0.72], [0.09, 0.45, 0.8], 0.039, rubber);
  for (const side of [-1, 1]) {
    ball(p, 0.17 * side, 0.575, 0.783, 0.07, 0.043, 0.08, 0xf3aa3a, "glow");
    rod(
      p,
      [0.213 * side, 0.65, 0.39],
      [0.193 * side, 0.695, 0.732],
      0.033,
      metal,
    );
    rod(p, [0.193 * side, 0.695, 0.732], [0, 0.695, 0.786], 0.033, metal);
  }
  cyl(p, 0, 0.99, -0.465, 0.05, 0.69, 0.05, rubber, "base", 0, 0, 1.57);
  ball(p, 0, 0.99, -0.52, 0.39, 0.198, 0.23, color);
  ball(p, 0, 1, -0.627, 0.22, 0.108, 0.07, 0xfffbd8, "glow");
  for (const s of [-1, 1]) {
    rod(p, [s * 0.23, 0.98, -0.48], [s * 0.355, 1.21, -0.5], 0.017, rubber);
    ball(p, s * 0.359, 1.21, -0.5, 0.14, 0.08, 0.05, metal);
  }
  return bake(p);
}

export function angkot(scene) {
  const van = group(scene);
  panel(van, 0, 0.78, 0, 1.72, 0.83, 3.95, 0.115, 0x396a5e);
  panel(van, 0, 1.54, 0.22, 1.66, 0.82, 3.44, 0.088, 0xe2d5b1);
  panel(van, 0, 1.975, 0.22, 1.73, 0.174, 3.55, 0.084, platinum);
  for (let j = -3; j <= 3; j++)
    box(van, j * 0.193, 2.062, 0.26, 0.037, 0.014, 2.85, 0xcacac2);
  decal(van, 0, 1.537, 1.973, 1.41, 0.602, 0);
  rod(van, [0.52, 1.211, 1.989], [-0.095, 1.3, 1.989], 0.026, rubber);
  rod(van, [0.15, 1.26, 1.994], [-0.447, 1.351, 1.994], 0.026, rubber);
  box(van, 0, 1.124, 1.982, 1.42, 0.059, 0.023, metal);
  box(van, 0, 0.929, 1.99, 0.32, 0.047, 0.047, rubber);
  box(van, 0, 0.525, 2.054, 1.51, 0.033, 0.017, metal);
  cyl(
    van,
    -0.591,
    0.244,
    1.896,
    0.087,
    0.35,
    0.087,
    0x383938,
    "base",
    Math.PI / 2,
  );
  for (const s of [-1, 1]) {
    for (const z of [-1.2, 1.2]) {
      part(
        van,
        "tyre",
        s * 0.795,
        0.351,
        z,
        0.705,
        0.705,
        0.93,
        rubber,
        "base",
        0,
        Math.PI / 2,
      );
      cyl(
        van,
        s * 0.84,
        0.35,
        z,
        0.381,
        0.19,
        0.381,
        metal,
        "base",
        0,
        0,
        1.57,
      );
    }
    box(van, 0, 1.54, s * 1.73 + 0.22, 1.48, 0.659, 0.039, 0x21333d);
    box(van, 0, 0.41, 1.994 * s, 1.78, 0.157, 0.129, rubber);
    box(van, 0, 0.65, s * 1.993, 0.46, 0.174, 0.05, 0xf4b630);
    box(van, s * 0.862, 1.113, 0.02, 0.022, 0.123, 3.91, 0xfdac41);
    box(van, s * 0.86, 1.1, 0.02, 0.025, 0.039, 3.91, 0xffefc9);
    box(van, s * 0.666, 0.89, -1.996, 0.332, 0.202, 0.06, 0xffefc9, "glow");
    box(van, s * 0.604, 0.821, 1.977, 0.015, 0.561, 0.018, 0x1f3934);
    panel(van, s * 0.719, 0.829, 1.99, 0.19, 0.451, 0.079, 0.038, 0x301d1c);
    for (const [i, c] of [0xa32017, 0xbf3224, 0xebe2cd, 0xe68c28].entries()) {
      box(
        van,
        s * 0.719,
        0.68 + 0.099 * i,
        2.032,
        0.146,
        0.087,
        0.01,
        c,
        "glow",
      );
      for (let k = -1; k <= 1; k++)
        box(
          van,
          s * 0.719,
          0.68 + 0.099 * i + 0.021 * k,
          2.04,
          0.128,
          0.005,
          0.006,
          0x843d24,
        );
    }
    for (let i = 0; i < 4; i++)
      box(
        van,
        s * 0.841,
        1.544,
        -1.04 + i * 0.841,
        0.036,
        0.643,
        0.759,
        0x21333d,
      );
  }
  for (const side of [-1, 1]) {
    box(van, side * 0.885, 1.13, -0.39, 0.04, 0.044, 0.21, metal);
    box(van, side * 0.872, 1.12, 0.24, 0.037, 0.042, 0.25, metal);
    box(van, side * 0.871, 0.79, -0.16, 0.012, 0.53, 0.023, 0x22302b);
    rod(
      van,
      [side * 0.8, 1.23, -1.45],
      [side * 1.04, 1.4, -1.45],
      0.034,
      rubber,
    );
    box(van, side * 1.04, 1.42, -1.45, 0.17, 0.25, 0.085, 0x272f2e);
    for (const z of [-1.2, 1.2])
      for (let i = 0; i < 6; i++)
        ball(
          van,
          side * 0.942,
          0.35 + 0.11 * Math.sin(i * 1.047),
          z + 0.11 * Math.cos(i * 1.047),
          0.023,
          0.034,
          0.034,
          rubber,
        );
  }
  box(van, 0, 0.71, 2.01, 0.51, 0.187, 0.04, 0xe5bb40);
  decal(van, 0, 0.714, 2.034, 0.5, 0.16, 1);
  for (let i = 0; i < 4; i++)
    box(van, 0, 0.56 + i * 0.077, -1.998, 0.85, 0.046, 0.054, rubber);
  box(van, 0, 1.89, 1.97, 1.56, 0.045, 0.07, 0x171f21);
  return bake(van);
}
const platinum = 0xdeddd5;
