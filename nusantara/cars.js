import * as T from "three";
import { applyProceduralSurface } from "./procedural-texture.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { box, rod, part, bake, cyl, material, sky, wet, paint } from "./kit.js";
export const names = ["Aruna MPV", "Lintang Cross", "Merapi SUV"];
const models = [];
const rubber = 0x141619,
  chrome = 0xbec6c8;
const enamel = applyProceduralSurface(new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 62,
  specular: 0x686868,
}),"paint",true);
const windowPane = new T.MeshPhongMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  shininess: 110,
});
windowPane.onBeforeCompile = (shader) => {
  shader.uniforms.glassSky = { value: sky };
  shader.uniforms.afterDark = wet;
  shader.fragmentShader =
    "uniform sampler2D glassSky;uniform float afterDark;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec3 view=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 vec3 refl=texture2D(glassSky,vec2(.5+atan(view.z,view.x)*.159,.53+abs(view.y)*.42)).rgb;
 outgoingLight+=refl*(1.-afterDark*.93)*(.06+.31*smoothstep(-.15,.5,view.y));
 #include <opaque_fragment>`,
    );
};
function build(i) {
  const g = new T.Group(),
    lux = i === 0,
    suv = i === 2;
  const color = [0xeeeae0, 0x86312c, 0x30383d][i],
    h = [1.91, 1.66, 1.83][i],
    w = [0.91, 0.87, 0.92][i],
    sill = suv ? 1.16 : 1.05;
  const front = lux ? -1.69 : -1.35,
    top = lux ? -0.98 : -0.58;
  function round(x, y, z, a, b, c, r, col, key = "paint") {
    return part(
      g,
      new RoundedBoxGeometry(a, b, c, 2, r),
      x,
      y,
      z,
      1,
      1,
      1,
      col,
      key,
    );
  }
  round(0, 0.45, 0, 2 * w, 0.41, 4.44, 0.16, suv ? rubber : color);
  round(0, (sill + 0.44) / 2, 0, 2 * w, sill - 0.37, 4.39, 0.18, color);
  round(
    0,
    sill - 0.058,
    (front - 2.1) / 2,
    1.65,
    0.15,
    front + 2.16,
    0.067,
    color,
  );
  // A tapered cabin with wraparound glass and sloping pillars.
  const rear = suv ? 1.87 : 1.99;
  const windshield = new T.BufferGeometry();
  const v = [];
  for (const [y, f, b, a] of [
    [sill, front, 2.12, w - 0.04],
    [h - 0.08, top, rear, w - 0.15],
  ]) {
    for (const [x, z] of [
      [-a + 0.13, f],
      [a - 0.13, f],
      [a, f + 0.16],
      [a, b - 0.13],
      [a - 0.1, b],
      [-a + 0.1, b],
      [-a, b - 0.13],
      [-a, f + 0.16],
    ])
      v.push(x, y, z);
  }
  windshield.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  windshield.setAttribute(
    "uv",
    new T.Float32BufferAttribute(new Array(32).fill(0), 2),
  );
  const indices = [];
  for (let j = 0; j < 8; j++) {
    const k = (j + 1) % 8;
    indices.push(j, j + 8, k, k, j + 8, k + 8);
  }
  windshield.setIndex(indices);
  windshield.computeVertexNormals();
  part(g, windshield, 0, 0, 0, 1, 1, 1, 0x172734, "autoGlass");
  round(
    0,
    h - 0.056,
    (top + rear) / 2,
    2 * w - 0.21,
    0.14,
    rear - top + 0.16,
    0.065,
    color,
  );
  round(0, h - 0.06, rear + 0.08, 2 * w - 0.23, 0.092, 0.31, 0.04, color);
  box(g, 0, h - 0.115, rear + 0.23, 0.62, 0.034, 0.024, 0xff3429, "glow");
  round(0, sill - 0.37, -2.2, lux ? 1.15 : 0.96, 0.56, 0.09, 0.045, rubber, "rubber");
  for (let j = 0; j < (lux ? 9 : 4); j++)
    box(
      g,
      0,
      sill - 0.59 + j * (lux ? 0.055 : 0.12),
      -2.251,
      (lux ? 1.05 : 0.84) - j * 0.013,
      0.019,
      0.02,
      chrome,
    );
  box(g, 0, sill - 0.085, 2.196, 1.5, 0.07, 0.026, lux ? 0x861b1f : chrome, "metal");
  for (const sign of [-1, 1]) {
    const x = w * sign;
    const strut = (b, t, r, c) =>
      rod(
        g,
        [x - 0.033 * sign, sill, b],
        [x - 0.14 * sign, h - 0.065, t],
        r,
        c,
      );
    strut(front + 0.135, top + 0.13, 0.05, color);
    strut(-0.04, 0.06, 0.062, rubber, "rubber");
    strut(1, 1.02, 0.055, rubber, "rubber");
    strut(1.98, rear - 0.13, suv ? 0.116 : 0.073, color);
    box(g, x, sill - 0.075, 0.26, 0.026, 0.029, 3.41, chrome, "metal");
    box(g, x, 0.343, 0, 0.07, 0.09, 2.32, suv ? chrome : rubber, "rubber");
    for (const j of [-0.04, 0.92]) {
      box(g, x, 0.714, j, 0.012, 0.55, 0.009, 0x333234);
      round(x, sill - 0.18, j - 0.15, 0.046, 0.05, 0.21, 0.02, chrome, "metal");
    }
    round(
      x * 1.105,
      sill + 0.084,
      front + 0.43,
      0.224,
      0.145,
      0.155,
      0.06,
      color,
    );
    box(
      g,
      x * 1.108,
      sill + 0.086,
      front + 0.512,
      0.158,
      0.091,
      0.01,
      0x62777b,
    );
    if (suv)
      rod(
        g,
        [x * 0.76, h + 0.035, -0.33],
        [x * 0.76, h + 0.035, 1.74],
        0.034,
        chrome,
      );
    for (const s of [-1, 1]) {
      const tail = s > 0;
      round(
        0.651 * sign,
        sill - 0.157,
        2.147 * s,
        0.389,
        0.173,
        0.124,
        0.059,
        tail ? 0x710e19 : rubber,
      );
      box(
        g,
        0.638 * sign,
        sill - 0.122,
        2.218 * s,
        0.393,
        0.039,
        0.016,
        tail ? 0xff3729 : 0xfff7e5,
        "glow",
        0,
        0,
        sign * 0.135,
      );
      box(
        g,
        0.814 * sign,
        sill - 0.225,
        2.192 * s,
        0.041,
        lux ? 0.19 : 0.28,
        0.043,
        tail ? 0xf73125 : 0xffdd9b,
        "glow",
      );
      box(
        g,
        0.72 * sign,
        0.44,
        2.205 * s,
        0.179,
        0.043,
        0.019,
        tail ? 0xbc2622 : chrome,
      );
      const z = s * 1.385,
        y = suv ? 0.382 : 0.347,
        r = 2 * y;
      cyl(
        g,
        x * 0.934,
        y,
        z,
        r * 0.96,
        0.18,
        r * 0.96,
        rubber,
        "base",
        0,
        0,
        Math.PI / 2,
      );
      part(
        g,
        "tyre",
        x * 0.982,
        y,
        z,
        r,
        r,
        0.87,
        rubber,
        "base",
        0,
        Math.PI / 2,
      );
      cyl(
        g,
        x * 1.019,
        y,
        z,
        r * 0.55,
        0.037,
        r * 0.55,
        0x46474a,
        "base",
        0,
        0,
        Math.PI / 2,
      );
      part(
        g,
        "ring",
        x * 1.044,
        y,
        z,
        r * 0.56,
        r * 0.56,
        0.7,
        chrome,
        "base",
        0,
        Math.PI / 2,
      );
      for (let j = 0; j < 6; j++)
        box(
          g,
          x * 1.05,
          y,
          z,
          0.024,
          0.383,
          0.026,
          chrome,
          "base",
          (Math.PI * j) / 6,
        );
      cyl(
        g,
        x * 1.069,
        y,
        z,
        0.093,
        0.023,
        0.093,
        chrome,
        "base",
        0,
        0,
        Math.PI / 2,
      );
    }
    round(0, sill - 0.348, sign * 2.237, 0.46, 0.131, 0.038, 0.015, 0x17191b);
  }
  rod(
    g,
    [-0.04, sill + 0.105, 2.127],
    [0.52, sill + 0.157, 2.117],
    0.024,
    rubber,
  );
  for (let j = 0; j < 5; j++)
    box(g, (j - 2) * 0.061, sill - 0.156, 2.205, 0.041, 0.026, 0.018, chrome, "metal");
  box(g, 0, 0.367, 2.219, 1.52, 0.043, 0.042, rubber, "rubber");
  bake(g);
  const plate = paint(256, 76, (c) => {
    c.fillStyle = "#171819";
    c.fillRect(0, 0, 256, 76);
    c.strokeStyle = "#c5c3ba";
    c.lineWidth = 2;
    c.strokeRect(4, 4, 248, 68);
    c.textAlign = "center";
    c.font = "bold 36px sans-serif";
    c.fillStyle = "#eeeeea";
    c.fillText(["AA 1924 JK", "AA 2473 BA", "AA 1657 NT"][i], 128, 44);
    c.font = "bold 17px sans-serif";
    c.fillText("09 • 29", 128, 65);
  });
  const tag = new T.Mesh(
    new T.PlaneGeometry(0.49, 0.148),
    new T.MeshBasicMaterial({ map: plate }),
  );
  tag.position.set(0, sill - 0.347, 2.26);
  g.add(tag);
  const nose = tag.clone();
  nose.position.z = -2.26;
  nose.rotation.y = Math.PI;
  g.add(nose);
  for (const mesh of g.children) {
    if (mesh.material === material("paint")) mesh.material = enamel;
    if (mesh.material === material("autoGlass")) mesh.material = windowPane;
  }
  return g;
}
export function car(scene, i) {
  const o = (models[i] ??= build(i)).clone();
  scene.add(o);
  return o;
}
