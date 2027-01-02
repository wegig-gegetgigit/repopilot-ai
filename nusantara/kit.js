import * as T from "three";
import { applyProceduralSurface } from "./procedural-texture.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

let seed = 712;
export const rnd = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const group = (parent, x = 0, y = 0, z = 0) => {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
};
export function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const maps = {};
// Load a single resolution of each atlas. A profile switch takes effect on reload.
let quality;
try {
  quality = localStorage.getItem("lj-quality");
} catch {}
export const useHD = (quality) =>
  quality === "high" ||
  ((quality === "balanced" || !quality || quality === "auto") &&
    !matchMedia("(pointer:coarse)").matches &&
    (navigator.deviceMemory || 8) >= 8 &&
    navigator.hardwareConcurrency > 4);
export const hd = useHD(quality);
const loader = new T.TextureLoader();
const asset = (file) =>
  globalThis.lintasArt?.[file] || "./art/" + file + ".webp";
for (const [key, file] of Object.entries({
  road: "asphalt_02",
  facades: "facades",
  tile: "concrete_pavers_02",
  grass: "grass_ground",
  wood: "bark_brown_02",
  roof: "clay_roof_tiles_02",
  stone: "concrete_wall_004",
  wall: "worn_plaster_wall",
  cloth: "denim_fabric",
})) {
  const t = loader.load(
    asset(
      file +
        (hd && ["road", "roof", "wall", "tile"].includes(key) ? "_hd" : ""),
    ),
  );
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  maps[key] = t;
}
export const sky = loader.load(asset("kloofendal_48d_partly_cloudy_puresky"));
sky.colorSpace = T.SRGBColorSpace;
maps.leaves = paint(512, 512, (c) => {
  for (let i = 0; i < 130; i++) {
    let a = rnd() * 6.28,
      r = Math.sqrt(rnd()) * 183,
      x = 256 + Math.cos(a) * r,
      y = 256 + Math.sin(a) * r;
    c.strokeStyle = "#383321";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(256, 280);
    c.lineTo(x, y);
    c.stroke();
    for (let j = 0; j < 56; j++) {
      const v = Math.floor(58 + 135 * rnd() + 40 * (1 - y / 512));
      c.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      c.beginPath();
      c.ellipse(
        x + (rnd() - 0.5) * 100,
        y + (rnd() - 0.5) * 100,
        4 + rnd() * 9,
        2 + rnd() * 4,
        rnd() * 3,
        0,
        6.29,
      );
      c.fill();
    }
  }
});
const shops = [
  "SOTO AYAM",
  "KOPI TIDAR",
  "TOKO MAJU",
  "BAKSO SAPI",
  "BENGKEL",
  "MIE JAWA",
  "ANGKRINGAN",
  "NASI GORENG",
];
maps.sign = paint(1024, 1536, (c) => {
  shops.forEach((title, i) => {
    const y = i * 192;
    c.fillStyle = ["#852923", "#1b4541", "#1e3449", "#ebc569"][i % 4];
    c.fillRect(0, y, 1024, 192);
    c.fillStyle = i % 4 === 3 ? "#912d1a" : "#fff0c5";
    c.textAlign = "center";
    c.font = "900 108px sans-serif";
    c.fillText(title, 512, y + 117, 960);
    c.font = "bold 30px sans-serif";
    c.fillText(
      ["•   ASLI  MAGELANG   •", "•   SEJAK  1986   •", "•   LINTAS  JAWA   •"][
        i % 3
      ],
      512,
      y + 164,
    );
    c.fillRect(0, y + 8, 1024, 4);
    c.fillRect(0, y + 180, 1024, 4);
  });
});
export const wet = { value: 0 };
const mats = new Map();
export function material(key = "base") {
  if (!mats.has(key)) {
    const options = {
      map: maps[key] || null,
      vertexColors: true,
      side: T.DoubleSide,
    };
    const normalSurface=["wall","facades","stone","wood","roof","tile","road","grass","cloth","metal","rubber","skin","hair","paint"].includes(key);
    const m=key==="glow"?new T.MeshBasicMaterial(options)
      :normalSurface?new T.MeshPhongMaterial({...options,shininess:key==="metal"?30: key==="paint"?48:8,specular:key==="metal"?0x3a3b3a:0x171817})
      :new T.MeshLambertMaterial(options);
    if (key === "cloth") {
      // Retain the denim weave without dyeing every shirt blue.
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
        vec3 weave=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=vec3(dot(weave,vec3(.2126,.7152,.0722))*2.18);
        `,
        );
      };
    }
    if (key === "leaves") {
      m.alphaTest = 0.5;
      m.shadowSide = T.DoubleSide;
    }
    if (key === "road") {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.wet = wet;
        shader.vertexShader =
          "varying vec3 roadPos;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nroadPos=position;",
          );
        shader.fragmentShader =
          "uniform float wet; varying vec3 roadPos;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
 float side=abs(roadPos.x);
 float ripple=fract(diffuseColor.g*9.0+sin(roadPos.z*53.0)*0.25);
 float line=1.0-smoothstep(0.0,0.3+ripple*0.86,abs(side-3.45));
 float pool=pow(0.5+0.5*cos((roadPos.z+301.0)*0.392699),3.0);
 outgoingLight+=wet*(vec3(0.017,0.026,0.042)*ripple+vec3(1.0,0.45,0.11)*line*pool*ripple);
 #include <opaque_fragment>`,
          );
      };
    }
    if (!["sign", "glow"].includes(key)) applyProceduralSurface(m,key,normalSurface);
    mats.set(key, m);
  }
  return mats.get(key);
}
// Thin wires and stems rarely cover more than a few pixels. Share a
// five-sided tube and reserve the capped profile for larger cylinders.
const thinTube = new T.CylinderGeometry(0.5, 0.5, 1, 5, 1, true);
const bead = new T.SphereGeometry(0.5, 5, 4);
const geos = {
  box: new T.BoxGeometry(),
  ball: new T.SphereGeometry(0.5, 12, 8),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  plane: new T.PlaneGeometry(),
  roof: new T.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4),
  tyre: new T.TorusGeometry(0.39, 0.11, 8, 24),
  ring: new T.TorusGeometry(0.48, 0.02, 6, 32),
};
export function part(
  parent,
  shape,
  x,
  y,
  z,
  w,
  h,
  d,
  color,
  key = "base",
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const geometry =
    shape === "cyl" && Math.max(w, d) < 0.13 && h > 2 * w
      ? thinTube
      : shape === "ball" && Math.max(w, d, h) < 0.23
        ? bead
        : geos[shape] || shape;
  const g = geometry.clone();
  if (!g.index)
    g.setIndex(
      Array.from({ length: g.attributes.position.count }, (_, i) => i),
    );
  const { position, uv, normal } = g.attributes;
  const tint = new T.Color(color);
  tint.multiplyScalar(
    {
      wall: 2.45,
      stone: 2.9,
      cloth: 1.37,
      grass: 1.84,
      wood: 1.42,
      roof: 1.36,
      tile: 1.31,
      leaves: 1.19,
    }[key] || 1,
  );
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    tint.toArray(colors, i * 3);
    if (key === "sign")
      uv.setY(i, (uv.getY(i) * 0.98 + 7 - Number(color) + 0.01) / 8);
    else if (maps[key] && key !== "leaves") {
      const scale =
        { grass: 6, road: 4, wood: 2, roof: 3, tile: 3, cloth: 0.65 }[key] || 4;
      const u = Math.abs(normal.getX(i)) > 0.8 ? d : w;
      const v = Math.abs(normal.getY(i)) > 0.8 ? d : h;
      uv.setXY(i, (uv.getX(i) * u) / scale, (uv.getY(i) * v) / scale);
    }
  }
  if (key === "sign") colors.fill(1);
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  const mesh = new T.Mesh(g, material(key));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.rotation.set(rx, ry, rz, "YXZ");
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export const box = (parent, ...a) => part(parent, "box", ...a);
export const ball = (parent, ...a) => part(parent, "ball", ...a);
export const cyl = (parent, ...a) => part(parent, "cyl", ...a);
export function rod(p, a, b, r, color, key = "base") {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b),
    mid = start.clone().lerp(end, 0.5);
  const mesh = cyl(
    p,
    ...mid.toArray(),
    r,
    start.distanceTo(end),
    r,
    color,
    key,
  );
  mesh.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    end.sub(start).normalize(),
  );
  return mesh;
}
// Merge once per chunk and material. Keep animated joints in their own groups.
export function bake(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    batches = new Map();
  root.traverseVisible((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!batches.has(m)) batches.set(m, []);
    batches
      .get(m)
      .push(
        o.geometry.applyMatrix4(
          new T.Matrix4().multiplyMatrices(inv, o.matrixWorld),
        ),
      );
  });
  root.clear();
  for (const [mat, gs] of batches) {
    const mesh = new T.Mesh(mergeGeometries(gs), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    for (const g of gs) g.dispose();
  }
  return root;
}
