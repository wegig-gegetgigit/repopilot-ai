import { temple, BX, BZ, BASE, extent } from "./borobudur.js";
import * as T from "three";
import { configureMap, setShadowSurfaces } from "./shadow-mapping.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const status = document.querySelector("#status");
const select = document.querySelector("select");
const gl = new T.WebGLRenderer({ antialias: true });
document.body.append(gl.domElement);
const world = new T.Scene();
world.background = new T.Color(0xcde6ed);
world.fog = new T.Fog(0xcde6ed, 1000, 2300);
const cam = new T.PerspectiveCamera(50, 1, 1, 4500);
const controls = new OrbitControls(cam, gl.domElement);
controls.maxPolarAngle = Math.PI * 0.44;
controls.minDistance = 70;
controls.maxDistance = 1400;
const sun = new T.DirectionalLight(0xfff5d8, 2);
sun.position.set(-1, 1, 0.6);
world.add(sun, sun.target, new T.HemisphereLight(0xffffff, 0xc3cab6, 1.6));
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;
gl.shadowMap.autoUpdate = false;
configureMap(sun, 1536, 900, -0.00045, 0.7, 1.5);
const anchor = new T.Vector3(Infinity, Infinity, Infinity);
const draw = (force = false) => {
  if (force || anchor.distanceTo(controls.target) > 55) {
    anchor.copy(controls.target);
    sun.target.position.copy(anchor);
    sun.position.copy(anchor).add(new T.Vector3(-1500, 1500, 900));
    sun.target.updateMatrixWorld();
    // Static 2km terrain and structures, refreshed on new tiles/focus only.
    gl.shadowMap.needsUpdate = true;
  }
  gl.render(world, cam);
};
function resize() {
  gl.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  draw();
}
resize();
window.addEventListener("resize", resize);
const loader = new GLTFLoader(),
  active = new Map();
function dispose(root) {
  root.traverse((m) => {
    if (m.isMesh) {
      m.geometry.dispose();
      m.material.dispose();
    }
  });
  world.remove(root);
}
async function start() {
  const { tiles, places, size, heights } = await (
    await fetch("./map/index.json")
  ).json();
  for (const name of Object.keys(places)) select.add(new Option(name, name));
  const landmark = temple(true);
  landmark.position.set(BX, BASE, BZ);
  setShadowSurfaces(landmark);
  world.add(landmark);
  let center = "";
  function update() {
    const { x, z } = controls.target;
    const a = Math.round(x / size) * size,
      b = Math.round(z / size) * size;
    if (center === a + "," + b) return;
    center = a + "," + b;
    const near = tiles.filter(
      (t) => Math.abs(t.x - a) <= size && Math.abs(t.z - b) <= size,
    );
    near.sort(
      (p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z),
    );
    for (const [t, state] of active) {
      if (!near.includes(t)) {
        if (state.root) dispose(state.root);
        active.delete(t);
      }
    }
    function report() {
      const states = [...active.values()];
      status.textContent = !states.length
        ? "Di luar peta · pilih lokasi"
        : states.some((s) => s.failed)
          ? "Sebagian peta gagal dimuat"
          : states.filter((s) => s.root).length +
            " / " +
            states.length +
            " bagian • 2 km per bagian";
    }
    for (const t of near) {
      if (active.has(t)) continue;
      const state = {};
      active.set(t, state);
      loader.load(
        "./map/" + t.file,
        ({ scene }) => {
          if (active.get(t) !== state) {
            dispose(scene);
            return;
          }
          scene.position.set(t.x, 0, t.z);
          scene.traverse((m) => {
            if (m.isMesh) {
              // The generic OSM extrusion otherwise shows through the central stupa.
              if (extent(t.x, t.z) < size / 2) {
                const positions = m.geometry.attributes.position;
                for (let i = 0; i < positions.count; i++) {
                  const r = extent(
                    positions.getX(i) + t.x,
                    positions.getZ(i) + t.z,
                  );
                  if (m.name === "terrain") {
                    positions.setY(
                      i,
                      T.MathUtils.lerp(
                        BASE,
                        positions.getY(i),
                        T.MathUtils.smoothstep(r, 86, 130),
                      ),
                    );
                  } else if (r < 70) positions.setY(i, BASE - 0.3);
                }
                positions.needsUpdate = true;
              }
              m.material.side = T.DoubleSide;
              m.material.flatShading = true;
            }
          });
          setShadowSurfaces(scene);
          world.add(scene);
          state.root = scene;
          report();
          draw(true);
        },
        undefined,
        () => {
          state.failed = true;
          report();
        },
      );
    }
    report();
  }
  function jump() {
    const [x, z] = places[select.value];
    const y = select.value === "Borobudur" ? BASE : heights[select.value];
    controls.target.set(x, y, z);
    cam.position.set(x + 180, y + 450, z + 470);
    if (select.value === "Borobudur") {
      controls.target.y += 12;
      cam.position.set(x + 55, y + 83, z + 120);
    }
    controls.update();
    update();
    draw(true);
  }
  controls.addEventListener("change", () => {
    update();
    draw();
  });
  select.onchange = jump;
  jump();
}
start().catch((e) => {
  status.textContent = "Gagal memuat indeks peta";
  console.error(e);
});
