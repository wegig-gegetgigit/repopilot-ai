import * as T from "three";
import { box, cyl, rod, ball, group, bake, paint } from "./kit.js";
import { person } from "./people.js";
import {
  configureMap,
  shadowProfiles,
  setShadowSurfaces,
} from "./shadow-mapping.js";
const routines = [
  [
    "Masak di dapur",
    "Monggo! Ini lagi bikin kupat tahu. Tunggu sambalnya, ya.",
  ],
  ["Senam pagi", "Ayo ikut peregangan. Besok kita lari di alun-alun!"],
  ["Menyiram tanaman", "Kemarin beli melati di pasar. Wangi, kan?"],
];
export function interior() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(53, 1, 0.04, 36);
  scene.background = new T.Color(0x312d2c);
  const ambient = new T.HemisphereLight(0xfff2d4, 0xc5c0be, 1.45);
  const light = new T.PointLight(0xffdbad, 19, 11),
    daylight = new T.PointLight(0xfff6d9, 27, 10);
  light.position.set(-1, 3.25, 1.2);
  daylight.position.set(2.7, 2.24, -2.8);
  const windowLight = new T.DirectionalLight(0xffe1b3, 1.1);
  windowLight.position.set(2.7, 5.5, -2.5);
  windowLight.target.position.set(0, 0, 0);
  scene.add(ambient, light, daylight, windowLight, windowLight.target);
  let shadowProfile = "",
    lastMap = -Infinity;
  function shadows(gl, profile, time, pressure) {
    const next = profile === "eco" || profile === "low" ? 512 : 1024;
    if (shadowProfile !== profile) {
      configureMap(windowLight, next, 7, -0.0004, 0.023, 1.5);
      shadowProfile = profile;
      lastMap = -Infinity;
    }
    if (
      time - lastMap >=
      shadowProfiles[profile].interval * (pressure ? 3 : 1)
    ) {
      gl.shadowMap.needsUpdate = true;
      lastMap = time;
    }
  }
  const shell = group(scene);
  const timber = 0x78452b,
    teak = 0x48291c,
    cream = 0xdcc6a0,
    jade = 0x385952,
    steel = 0x636764;
  const b = (...args) => box(shell, ...args);
  const obstacles = [];
  function solid(x, z, w, d) {
    obstacles.push([x, z, w / 2 + 0.27, d / 2 + 0.27]);
  }
  b(0, -0.055, 0, 9, 0.1, 8, 0xc8b997, "tile");
  for (let i = -4; i <= 4; i++) {
    b(i, 0.002, 0, 0.014, 0.009, 8, 0x9b876d);
    b(0, 0.002, i, 9, 0.009, 0.013, 0x9b876d);
  }
  b(0, 2, -4, 9, 4, 0.15, cream, "wall");
  b(0, 0.21, -3.9, 9, 0.42, 0.11, teak, "wood");
  for (const s of [-1, 1]) {
    b(s * 4.5, 2, 0, 0.17, 4, 8, 0xb3b09a, "wall");
    b(s * 4.4, 0.21, 0, 0.08, 0.42, 8, teak, "wood");
    b(s * 4.35, 3.53, 0, 0.18, 0.21, 8, timber, "wood");
  }
  b(0, 3.56, -3.79, 9, 0.24, 0.17, timber, "wood");
  // Window with mullions, gathered cotton curtains and outside light.
  b(2.58, 2.03, -3.88, 2.68, 1.98, 0.15, teak);
  b(2.58, 2.03, -3.78, 2.5, 1.8, 0.08, 0xfff2cc, "glow");
  for (let j = 0; j < 3; j++)
    b(1.95 + j * 0.64, 2, -3.71, 0.046, 1.86, 0.045, timber);
  b(2.58, 2.41, -3.69, 2.6, 0.05, 0.055, timber);
  b(2.58, 3.17, -3.59, 3.35, 0.048, 0.05, teak);
  for (const s of [-1, 1])
    for (let j = 0; j < 6; j++)
      cyl(
        shell,
        2.58 + s * (1.1 + j * 0.083),
        2.02,
        -3.57 + 0.036 * Math.sin(j * 3.7),
        0.15,
        2.23,
        0.14,
        0xbe793d,
        "cloth",
      );
  // Kitchen.
  solid(-2.28, -3.39, 3.94, 1);
  b(-2.28, 0.47, -3.39, 3.94, 0.91, 0.92, timber, "wood");
  b(-2.28, 0.97, -3.39, 4, 0.11, 0.98, 0x504942, "stone");
  for (let j = 0; j < 5; j++) {
    const x = -3.85 + 0.78 * j;
    b(x, 0.48, -2.91, 0.73, 0.78, 0.053, teak, "wood");
    b(x, 0.48, -2.87, 0.62, 0.66, 0.052, timber, "wood");
    b(x, 0.725, -2.82, 0.21, 0.033, 0.05, 0xd5ae76);
    b(x, 2.59, -3.63, 0.753, 0.89, 0.57, jade);
    b(x, 2.32, -3.32, 0.24, 0.038, 0.051, 0xc9ba81);
    cyl(shell, x, 1.18, -3.7, 0.12, 0.33, 0.12, [0x8f5328, cream, jade][j % 3]);
  }
  b(-1.44, 1.06, -3.24, 1.23, 0.078, 0.54, 0x191d1f);
  cyl(shell, -1.46, 1.23, -3.23, 0.45, 0.28, 0.45, steel);
  cyl(shell, -1.46, 1.38, -3.23, 0.48, 0.04, 0.48, 0x252524);
  for (const s of [-1, 1])
    b(-1.46 + s * 0.265, 1.3, -3.21, 0.14, 0.05, 0.065, teak);
  // Rug, coffee table and couch.
  b(0.26, 0.01, 1.04, 4.55, 0.02, 3.45, 0x8e3325, "cloth");
  for (let i = 0; i < 4; i++) {
    const a = 4.37 - i * 0.125,
      d = 3.27 - i * 0.12;
    for (const s of [-1, 1]) {
      b(0.26, 0.023, 1.04 + (s * d) / 2, a, 0.01, 0.029, cream);
      b(0.26 + (s * a) / 2, 0.023, 1.04, 0.034, 0.009, d, cream);
    }
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -1; j <= 1; j++)
      b(
        0.26 + i * 0.74,
        0.025,
        1.04 + j * 0.75,
        0.19,
        0.007,
        0.19,
        0xc18d4c,
        "base",
        0,
        0.785,
      );
  solid(-2.98, 0.81, 1.23, 3.28);
  b(-2.98, 0.26, 0.81, 1.23, 0.46, 3.28, teak, "wood");
  b(-3.49, 0.75, 0.81, 0.27, 1, 3.25, jade, "cloth");
  for (let j = 0; j < 3; j++) {
    b(-2.9, 0.54, -0.19 + j, 1, 0.23, 0.965, jade, "cloth");
    b(-3.25, 0.9, -0.19 + j, 0.27, 0.63, 0.98, jade, "cloth", 0, 0, 0.15);
    if (j !== 1)
      b(
        -3,
        0.86,
        -0.19 + j,
        0.21,
        0.47,
        0.46,
        0xcd7945,
        "cloth",
        0.34,
        0,
        0.29,
      );
  }
  solid(-0.51, 0.89, 1.18, 1.87);
  b(-0.51, 0.49, 0.89, 1.18, 0.082, 1.87, timber, "wood");
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      b(-0.51 + s * 0.49, 0.25, 0.89 + t * 0.85, 0.07, 0.5, 0.08, teak);
  cyl(shell, -0.5, 0.55, 1, 0.45, 0.04, 0.45, cream);
  for (let i = 0; i < 6; i++)
    ball(
      shell,
      -0.5 + Math.sin(i) * 0.11,
      0.632,
      1 + Math.cos(i) * 0.11,
      0.135,
      0.129,
      0.14,
      0xe8982d,
    );
  b(-0.63, 0.57, 0.24, 0.5, 0.07, 0.35, jade, "base", 0, 0.25);
  solid(3.86, 0.82, 1, 2.9);
  b(3.86, 0.37, 0.82, 1, 0.71, 2.9, timber, "wood");
  b(3.74, 1.49, 0.82, 0.102, 1.35, 2.36, 0x15191a);
  b(3.67, 1.49, 0.82, 0.05, 1.25, 2.26, 0x253439);
  solid(2.8, -2.75, 0.95, 0.95);
  cyl(shell, 2.8, 0.38, -2.75, 0.67, 0.76, 0.67, 0xa45836, "stone");
  for (let i = 0; i < 17; i++) {
    const x = 2.8 + 0.38 * Math.sin(i * 2.39),
      z = -2.75 + 0.39 * Math.cos(i * 2.39),
      y = 1.15 + 0.26 * Math.sin(i * 1.58);
    rod(shell, [2.8, 0.67, -2.75], [x, y, z], 0.034, 0x294631);
    ball(
      shell,
      x,
      y,
      z,
      0.21,
      0.56,
      0.15,
      i % 2 ? 0x567438 : 0x274835,
      "base",
      0.8 * Math.cos(i * 2.39),
      0,
      -0.8 * Math.sin(i * 2.39),
    );
  }
  bake(shell);
  setShadowSurfaces(shell);
  const shade = paint(64, 64, (c) => {
    const r = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, "#180a03aa");
    r.addColorStop(1, "#15080000");
    c.fillStyle = r;
    c.fillRect(0, 0, 64, 64);
  });
  const mat = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
  });
  function shadow(w, d) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    return m;
  }
  for (const [x, z, w, d] of obstacles)
    shadow(w * 3.1, d * 3).position.set(x, 0.035, z);
  const hero = person(scene, 0xbcae73),
    resident = person(scene, 0x984733, 4);
  setShadowSurfaces(hero.body);
  setShadowSurfaces(resident.body);
  const foot = shadow(1.3, 1.1),
    base = shadow(1.2, 1.2);
  const steam = Array.from({ length: 6 }, () =>
    ball(scene, 0, 0, 0, 0.059, 0.07, 0.059, 0xffefdf),
  );
  let routine = 0,
    t = 0,
    step = 0,
    chat = 0,
    vx = 0,
    vz = 0;
  function enter(id) {
    routine = Math.abs(id) % 3;
    chat = vx = vz = 0;
    hero.body.position.set(0.95, 0.04, 2.76);
    hero.body.rotation.y = 0;
    const [x, z] = [
      [-1.46, -2.43],
      [1.5, -1.14],
      [2.36, -1.72],
    ][routine];
    resident.body.position.set(x, 0.04, z);
    base.position.set(x, 0.04, z);
    return routines[routine][0];
  }
  function tick(dt, side, forward) {
    t += dt;
    chat = Math.max(0, chat - dt);
    const p = hero.body.position,
      q = resident.body.position;
    const free = (x, z) =>
      Math.abs(x) < 4.1 &&
      Math.abs(z) < 3.57 &&
      Math.hypot(x - q.x, z - q.z) > 0.61 &&
      !obstacles.some(
        ([a, b, w, d]) => Math.abs(a - x) < w && Math.abs(b - z) < d,
      );
    const rate = 2.55 / Math.max(1, Math.hypot(side, forward));
    vx = T.MathUtils.damp(vx, side * rate, 13, dt);
    vz = T.MathUtils.damp(vz, -forward * rate, 13, dt);
    const x = p.x,
      z = p.z;
    if (free(x + vx * dt, z)) p.x += vx * dt;
    if (free(p.x, z + vz * dt)) p.z += vz * dt;
    const d = Math.hypot(x - p.x, z - p.z);
    step += d * 3.8;
    hero.pose(
      step,
      Math.min(0.7, d / (dt || 1) / 3.6),
      false,
      0,
      1,
      chat ? "wave" : "",
      Math.min(1, chat * 3),
      t,
    );
    foot.position.set(p.x, 0.05, p.z);
    function look(actor, angle) {
      const diff = angle - actor.body.rotation.y;
      actor.body.rotation.y +=
        Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-10 * dt));
    }
    if (d > 0.0002 || chat)
      look(
        hero,
        chat ? Math.atan2(p.x - q.x, p.z - q.z) : Math.atan2(-vx, -vz),
      );
    look(
      resident,
      chat
        ? Math.atan2(q.x - p.x, q.z - p.z)
        : [0.04, Math.PI, -0.41][routine] + 0.12 * Math.sin(t * 3),
    );
    const amount = 0.65 + 0.29 * Math.sin(t * (routine === 1 ? 2 : 4));
    resident.pose(
      t * 3,
      0.06,
      false,
      0,
      1,
      chat ? "wave" : routine === 1 ? "hands" : "reach",
      chat ? Math.min(1, chat * 3) : amount,
      t,
    );
    steam.forEach((o, i) => {
      o.visible = routine === 0;
      const f = (t * 0.62 + i / 6) % 1;
      o.position.set(-1.46 + 0.12 * Math.sin(i + f * 3), 1.4 + f * 0.62, -3.23);
      o.scale.setScalar(0.05 * (1 - f));
    });
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < 1 ? 68 : 52;
    cam.updateProjectionMatrix();
    cam.position.set(p.x * 0.69, 3.09, p.z + 4.64);
    cam.lookAt(p.x * 0.81, 1.02, p.z - 1.84);
  }
  return {
    tick,
    shadows,
    scene,
    cam,
    enter,
    talk() {
      chat = 2.6;
      return routines[routine][1];
    },
  };
}
