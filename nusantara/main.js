import { createShadowMapper } from "./shadow-mapping.js";
import { silhouette } from "./silhouette.js";
import { palettes, visualMode, fogDensity, nearestLamp } from "./atmosphere.js";
import { shopping, assignment } from "./commissions.js";
import { deliveryJob, isCargoJob, cargoArrival } from "./delivery.js";
import { postcard } from "./postcard.js";
import { viewpoints, corridor } from "./downtown.js";
import { career, journeyScore } from "./career.js";
import { ojek, point, pickup, destination, heading } from "./ojek.js";
import { automaticProfile, profiles, pixelRatio } from "./performance.js";
import { farmer, harvest, fieldWorker } from "./farm.js";
import { guidance } from "./guidance.js";
import { breeze } from "./paddy.js";
import { interior } from "./interior.js";
import { sweep, occupied, touches } from "./collision.js";
import { activities } from "./play.js";
import { createReactions } from "./impact.js";
import { BX, BZ, BASE, extent, deck } from "./borobudur.js";
import * as T from "three";
import { sky, paint, wet, hd, useHD } from "./kit.js";
import { person, scooter } from "./people.js";
import { buildWorld, bend, slope, pavement } from "./world.js";
import { streetWorld } from "./streets.js";
import { navigatorUI } from "./navigator.js";
import { nearest } from "./geography.js";
const impact = createReactions();
const geo =
  (globalThis.lintasTiles || !globalThis.lintasArt) &&
  new URLSearchParams(location.search).get("mode") !== "misi";
const $ = (id) => document.getElementById(id);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.16, 950);
function getPref(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function setPref(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}
const auto = () =>
  automaticProfile({
    memory: navigator.deviceMemory,
    cores: navigator.hardwareConcurrency,
    touch: matchMedia("(pointer:coarse)").matches,
  });
let preference = getPref("lj-quality");
if (!Object.hasOwn(profiles, preference)) preference = "auto";
let shadowLabel = "";
let profile = preference === "auto" ? auto() : preference,
  eco = profile === "eco",
  low = profile !== "high",
  fps = 0;
$("quality").value = preference;
function unavailable(text) {
  document.querySelector("main").hidden = true;
  $("incompatible").hidden = false;
  if (text) $("reason").textContent = text;
}
let gl;
try {
  if (geo && !globalThis.DecompressionStream) throw Error("gzip unavailable");
  gl = new T.WebGLRenderer({
    antialias: true,
    logarithmicDepthBuffer: true,
    powerPreference: low ? "low-power" : "default",
  });
} catch (err) {
  unavailable();
  throw err;
}
gl.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  unavailable(
    "Memori grafis terputus. Tutup tab lain, lalu muat ulang dalam mode Hemat.",
  );
  setPref("lj-quality", "eco");
});
gl.toneMapping=T.ACESFilmicToneMapping;
gl.toneMappingExposure=1.14;
document.body.append(gl.domElement);
let shoulder = 0;
let scale = 1,
  slowFrames = 0,
  resizePending = false,
  scaleDirection = 0,
  scaleSamples = 0;
function requestResize() { resizePending = true; }
function resize() {
  resizePending = false;
  gl.setPixelRatio(
    pixelRatio(profile, innerWidth, innerHeight, devicePixelRatio, scale),
  );
  gl.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 69 : 54;
  cam.updateProjectionMatrix();
  $("quality").options[0].textContent =
    preference === "auto"
      ? "Otomatis · " + profiles[profile].title
      : "Otomatis";
  showMetrics();
}
function showMetrics() {
  const { width, height } = gl.domElement;
  $("metrics").textContent =
    width +
    " × " +
    height +
    " px" +
    (fps ? " · " + fps + " FPS" : "") +
    (shadowLabel ? " · " + shadowLabel : "") +
    (hd ? " · Tekstur 2K" : " · Tekstur 1K") +
    (hd !== useHD(preference) ? " · Muat ulang untuk ganti tekstur" : "");
}
onresize = requestResize;
resize();
const dome = new T.Mesh(
  new T.SphereGeometry(760, 40, 20),
  new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false }),
);
dome.rotation.y = 2;
scene.add(dome);
const sun = new T.DirectionalLight(0xffedcb, 2.4),
  ambient = new T.HemisphereLight(0xe5efff, 0xe2bf94, 1.5);
scene.add(ambient, sun, sun.target);
scene.fog = new T.FogExp2(0xb6c7d3, 0.0036);
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;
gl.shadowMap.autoUpdate = false;
sun.castShadow = true;
sun.shadow.normalBias = 0.028;
sun.shadow.bias = -0.00028;
// One capped local lamp shadow at night, in addition to directional moonlight.
const nightSpot = new T.SpotLight(0xffc56c, 45, 25, Math.PI * 0.4, 0.44, 1.7);
nightSpot.visible = false;
scene.add(nightSpot, nightSpot.target);
const shadowMapper = createShadowMapper(gl, sun, nightSpot);
const world = geo ? streetWorld(scene) : buildWorld(scene, profile);
let storage;
try {
  storage = window.localStorage;
} catch {}
const progress = career(storage);
const play = geo ? activities(scene, world, message, progress) : null;
let passenger, customer;
document.body.classList.toggle("geo", geo);
if (geo) {
  $("reset").textContent = "Kembali ke Magelang";
  $("deleteSave").hidden = false;
  $("switch").href = "./?mode=misi";
  $("switch").textContent = "Misi Jalan Pulang";
  $("marker").hidden = true;
  $("goal").textContent = "Memuat data geografis…";
}
if (globalThis.lintasArt) $("switch").remove();
let panorama = false,
  orbit = 0.49;
function setPanorama(on) {
  panorama = on;
  document.body.classList.toggle("panorama", on);
  $("aerial").textContent = on ? "Jalan kaki" : "Panorama";
  if (on) {
    orbit = 0.49;
    mode(false);
  }
}
$("aerial").onclick = () => setPanorama(!panorama);
$("summit").onclick = () => {
  const peak = extent(x, z) < 30;
  setPanorama(false);
  mode(false);
  x = BX;
  z = BZ + (peak ? 73 : 11);
  lastShadow = Infinity;
};
let mapDB,
  generation = 0,
  loading = false,
  mapBusy = false,
  retryAt = 0;
const guideRoad = geo ? guidance(scene) : null;
const navigation = geo
  ? navigatorUI(world, (...args) => teleport(...args, true), message, progress)
  : null;
let inside = false,
  room,
  door,
  job,
  visits = 0,
  worker,
  carrying = 0;
function farmAction() {
  if (ride || inside || panorama || loading || !geo || play.wanted)
    return false;
  const farming = job?.kind === "harvest";
  const [a, b] = farming ? job.points[0] : farmer;
  if (Math.hypot(x - a, z - b) > 2.36) return false;
  if (job && !farming) return false;
  if (!job) job = { kind: "harvest", pay: 35000, points: [...harvest] };
  if (carrying > 0) return true;
  if (job.points.length === 5) {
    message("Pak Darto  ·  Mas, tolong bawakan tiga ikat padi itu, ya.");
    job.points.shift();
  } else if (job.points.length === 1) {
    finish(true);
    message("Pak Darto  ·  Matur nuwun, Mas!   +Rp35.000");
  } else carrying = 0.68;
  return true;
}
const beacon = new T.Group();
const ring = new T.Mesh(
  new T.RingGeometry(1.3, 1.48, 48),
  new T.MeshBasicMaterial({
    color: 0xffc357,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.92,
  }),
);
ring.rotation.x = -Math.PI / 2;
const arrow = new T.Mesh(new T.OctahedronGeometry(0.25), ring.material);
arrow.scale.y = 1.46;
beacon.add(arrow, ring);
beacon.visible = false;
scene.add(beacon);
function activity(text = "") {
  $("objective").hidden = !text;
  if ($("objective").textContent !== text) $("objective").textContent = text;
}
function finish(success = false) {
  if (success && job) {
    play.reward(job);
    updateRank();
  }
  if (job?.kind === "errand") {
    world.errand = null;
    customer.body.visible = false;
  }
  if (job?.kind === "report" || isCargoJob(job?.kind)) navigation.guide(null);
  if (job?.kind === "ojek") {
    passenger.reset();
    navigation.guide(null);
  }

  job = null;
  carrying = 0;
  $("gather").hidden = true;
  world.eventLane = false;
  beacon.visible = false;
  activity();
}
function visitHouse() {
  if (loading || !geo || ride || panorama) return;
  if (play.wanted) return message("Selesaikan pengejaran dulu");
  if (!inside && !door) return;
  keys.clear();
  release();
  walkX = walkZ = 0;
  inside = !inside;
  document.body.classList.toggle("inside", inside);
  $("house").textContent = inside ? "H　Keluar" : "H　Masuk rumah";
  if (inside) {
    room ??= interior();
    if (job?.kind === "visit") activity("Sapa penghuni dengan E");
    $("routine").textContent = room.enter(door.id);
    $("routine").hidden = false;
    $("speak").hidden = false;
    $("msg").hidden = true;
  } else {
    $("routine").hidden = true;
    $("msg").hidden = true;
    lastShadow = Infinity;
  }
}
function deliver() {
  if (
    job?.kind !== "errand" ||
    ride ||
    inside ||
    loading ||
    job.items.size ||
    play.wanted ||
    Math.hypot(x - job.client.x, z - job.client.z) > 2.5
  )
    return false;
  const bonus = job.pay > 38000;
  finish(true);
  message(
    "Bu Ratih · Matur nuwun! " +
      (bonus ? "+Rp45.000 termasuk bonus" : "+Rp38.000"),
  );
  return true;
}
function speak() {
  if (deliver()) return;
  if (!inside) return farmAction() || play?.talk();
  const text = room.talk();
  if (job?.kind === "visit") {
    finish(true);
    message(text + "   +Rp15.000");
  } else message(text);
}
function punch() {
  if (geo && !loading && !ride && !inside && !panorama && extent(x, z) > 75)
    play.punch();
}
function updateRank() {
  const { level, points } = journeyScore(progress);
  $("rank").textContent = level;
  $("xp").style.transform = "scaleX(" + points / 5 + ")";
  $("experience").textContent =
    "Level " +
    level +
    "  ·  " +
    points +
    "/5 XP   ·   Dapatkan XP dari misi, kecamatan baru dan Paspor Foto.";
}
updateRank();
function renderRecord() {
  updateRank();
  const total = progress.cleared;
  $("score").textContent = total + " / " + progress.total + " kegiatan selesai";
  $("areaScore").textContent = progress.districts + " / 21 kecamatan";
  $("balance").textContent = "Rp" + progress.cash.toLocaleString("id-ID");
  $("record").textContent = progress.best
    ? "Sprint terbaik  " + (progress.best / 10).toFixed(1) + " dtk"
    : "Belum ada rekor sprint";
  $("scoreBar").max = progress.total;
  $("scoreBar").value = total;
  $("persistence").textContent = progress.persistent
    ? "Progres tersimpan di perangkat ini"
    : "Penyimpanan lokal belum aktif";
  for (const b of document.querySelectorAll(".choices button")) {
    const n = progress.completed[b.dataset.job];
    b.querySelector("em").textContent = n
      ? "✓"
      : String([...b.parentElement.children].indexOf(b) + 1).padStart(2, "0");
    b.classList.toggle("cleared", n > 0);
  }
}
function reply(n) {
  const spot = play?.answer(n);
  if (spot && !isCargoJob(job?.kind)) navigation.guide(spot);
}
$("reply1").onclick = () => reply(1);
$("reply2").onclick = () => reply(2);
$("punch").onclick = punch;
$("gather").onclick = () => deliver() || farmAction();
$("house").onclick = visitHouse;
$("jobs").onclick = () => {
  if (!mapDB || loading || inside || !panel.hidden) return;
  if (play.wanted) return message("Selesaikan pengejaran dulu");
  keys.clear();
  release();
  $("cancelJob").hidden = !job;
  renderRecord();
  $("board").showModal();
  rev();
};
$("board").onclose = rev;
$("dismiss").onclick = () => $("board").close();
$("cancelJob").onclick = () => {
  $("board").close();
  finish();
  navigation.guide(null);
  message("Aktivitas dibatalkan");
};
for (const button of document.querySelectorAll("[data-job]"))
  button.onclick = async () => {
    const kind = button.dataset.job;
    const delivery = deliveryJob(kind, mapDB?.manifest.places);
    if (isCargoJob(kind) && !delivery)
      return message("Tujuan belum tersedia di peta ini");
    $("board").close();
    navigation.guide(null);
    const home = kind === "visit";
    const start = point(15);
    const brief =
      kind === "report" ? assignment(progress.completed.report) : null;
    const ok = await (brief
      ? teleport(brief.shots[0].x, brief.shots[0].z, brief.shots[0].name)
      : kind === "errand"
        ? teleport(-24, 34, "Pasar Alun-Alun")
        : kind === "ojek"
          ? teleport(start.x, start.z, "Sawah Sleman", 366974350)
          : kind === "harvest"
            ? teleport(-7988.35, 11990.35, "Sawah Magelang", 699641837)
            : home
              ? teleport(-1870.9, 2737.45, "Rumah", 702365415)
              : teleport(0, 0, "Magelang"));
    if (!ok) return;
    if (kind === "sprint" || kind === "market") {
      x = -31.55;
      z = 52;
      world.eventLane = true;
    }
    if (brief) {
      job = brief;
      message(
        "Redaksi · Potret tiga lokasi sesuai waktu. Buka M untuk berpindah.",
      );
    } else if (kind === "errand") {
      if (!customer) {
        customer = person(scene, 0xb39062, 27);
        customer.body.traverse((o) => (o.castShadow = false));
      }
      job = world.errand = shopping(
        world.map.stalls,
        progress.completed.errand,
      );
      world.eventLane = true;
      message("Bu Ratih · Sudah saya bayar. Ambil di tiga lapak, ya!");
    } else if (kind === "ojek") {
      passenger ??= ojek(person(scene, 0xad622e, 5));
      passenger.reset();
      mode(true);
      facing = yaw = heading;
      x = point(15, 1.1).x;
      z = point(15, 1.1).z;
      cameraReach = 4.72;
      job = { kind, pay: 32000 };
      navigation.guide({ ...pickup, name: "Titik jemput" }, false, { x, z });
    } else if (kind === "harvest") {
      job = { kind, pay: 35000, points: [...harvest] };
    } else if (home) {
      if (!door) return message("Belum ada pintu di dekat sini");
      job = { kind, pay: 15000 };
    } else if (kind === "sprint") {
      job = {
        kind,
        pay: 18000,
        time: 22,
        points: [
          [-28.05, 34],
          [-19, 34],
          [-6, 34],
          [-19, 34],
          [-28.05, 34],
          [-31.55, 52],
        ],
      };
    } else if (kind === "market") {
      job = {
        kind,
        pay: 26000,
        points: [
          [-16, 34],
          [-31.55, 52],
        ],
      };
    } else {
      const drive = play.testDrive(Number(button.dataset.model));
      if (!drive) return message("Parkiran penuh. Coba kendaraan lain.");
      x = drive.x;
      z = drive.z;
      mode(true);
      facing = yaw = drive.yaw;
      if (delivery) {
        cameraReach = 7.65;
        job = delivery;
        const [a, b] = job.points[0];
        navigation.guide({ x: a, z: b, name: job.destination }, false, {
          x,
          z,
        });
        if (kind === "cargo-temanggung")
          message(
            "Ekspedisi · Antar paket ke Temanggung dengan MPV. Berhenti saat tiba.",
          );
      } else message("Uji jalan  ·  " + button.textContent.trim());
    }
  };
function updateJob(dt) {
  door = null;
  if (!ride && !panorama && !play.wanted && (!job || job.kind === "visit")) {
    let best = 2.22;
    for (const p of world.map.doors) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (
        d < best &&
        (x - p.x) * Math.sin(p.yaw) + (z - p.z) * Math.cos(p.yaw) > -1.08 &&
        !world.blocked((x + p.x) * 0.5, (z + p.z) * 0.5, 0.14)
      ) {
        best = d;
        door = p;
      }
    }
  }
  $("house").hidden = !door;
  beacon.visible = false;
  const farming = job?.kind === "harvest";
  const [fx, fz] = farming ? job.points[0] : farmer;
  if (worker || Math.hypot(x - farmer[0], z - farmer[1]) < 65) {
    worker ??= fieldWorker(scene);
    worker(world.map, x, z, clock, farming ? job.points.length : 0);
  }
  const close = Math.hypot(x - fx, z - fz) < 2.36;
  $("gather").hidden = ride || !close || play.wanted || (!!job && !farming);
  if (!$("gather").hidden) {
    const label =
      !job || job.points.length === 5
        ? "E　Sapa Pak Darto"
        : job.points.length === 1
          ? "E　Serahkan padi"
          : "E　Ambil padi";
    if ($("gather").textContent !== label) $("gather").textContent = label;
  }
  if (!job) return;
  if (job.kind === "report") {
    const target = job.shots[0],
      dist = Math.hypot(x - target.x, z - target.z);
    const ready = dist <= 12;
    const hint = !ready
      ? "M · Ikon kota"
      : night !== target.night
        ? "Ubah waktu"
        : Math.cos(yaw - target.yaw) < 0.79
          ? "Putar kamera"
          : "P · Potret";
    activity(
      4 -
        job.shots.length +
        "/3 · " +
        target.name +
        " · " +
        (target.night ? "malam" : "siang") +
        " · " +
        hint,
    );
    beacon.visible = dist < 90 && !ready;
    if (beacon.visible)
      beacon.position.set(
        target.x,
        world.map.height(target.x, target.z) + 0.1,
        target.z,
      );
    return;
  }
  if (job.kind === "errand") {
    job.advance(dt);
    const { client, items } = job;
    const d = Math.hypot(x - client.x, z - client.z);
    customer.body.visible = d < 54;
    if (customer.body.visible) {
      customer.body.position.set(
        client.x,
        world.map.height(client.x, client.z),
        client.z,
      );
      customer.body.rotation.y = Math.atan2(client.x - x, client.z - z);
      customer.pose(
        clock * 4,
        0,
        false,
        0,
        1,
        "wave",
        d < 5 ? 0.83 : 0.24,
        clock,
      );
    }
    const target = job.closest(x, z, world.map.stalls) ?? client;
    const dir = Math.atan2(target.x - x, z - target.z) + yaw;
    const pointer = "↑↗→↘↓↙←↖"[(Math.round((dir * 4) / Math.PI) + 8) % 8];
    const time = job.time > 0 ? " · " + Math.ceil(job.time) + " dtk bonus" : "";
    activity(
      items.size
        ? 3 -
            items.size +
            "/3 · " +
            [...items].join(" · ") +
            time +
            " " +
            pointer
        : "Bu Ratih · Serahkan di gerbang " + pointer,
    );
    beacon.visible = d < 69;
    if (beacon.visible) {
      beacon.position.set(
        target.x,
        world.map.height(target.x, target.z) + 0.1,
        target.z,
      );
      arrow.position.y = 1.59 + 0.09 * Math.sin(clock * 4);
      arrow.rotation.y = clock * 2;
    }
    if (!items.size && !ride && !play.wanted && d <= 2.5) {
      $("gather").hidden = false;
      $("gather").textContent = "E  Serahkan titipan";
    }
    return;
  }
  if (job.kind === "ojek") {
    const result = passenger.update({
      x,
      z,
      ground: bike.position.y,
      angle: facing,
      lean: bike.rotation.z,
      speed,
      dt,
      clock,
      map: world.map,
    });
    if (result.done) return finish(true);
    if (result.depart) {
      navigation.guide({ ...destination, name: "Titik turun" }, false, {
        x,
        z,
      });
      message("Monggo, Mas. Turunkan saya di ujung sawah.");
    }
    activity(result.line);
    beacon.visible = result.distance < 85;
    if (beacon.visible) {
      const p = result.target;
      beacon.position.set(p.x, world.map.height(p.x, p.z) + 0.11, p.z);
      arrow.position.y = 1.65 + 0.13 * Math.cos(clock * 4);
      arrow.rotation.y = clock * 2;
    }
    return;
  }
  if (farming) {
    if (carrying > 0) {
      if (!close || ride) carrying = 0;
      else {
        carrying = Math.max(0, carrying - dt);
        if (!carrying) {
          job.points.shift();
          return;
        }
      }
    }
    const n = job.points.length;
    const dir = Math.atan2(fx - x, z - fz) + yaw;
    const label =
      n === 5
        ? "Temui Pak Darto"
        : n === 1
          ? "Kembali ke Pak Darto"
          : "Ambil padi  " + (4 - n) + "/3";
    activity(
      label +
        "   " +
        "↑↗→↘↓↙←↖"[(Math.round((dir * 4) / Math.PI) + 8) % 8] +
        "  " +
        Math.round(Math.hypot(x - fx, z - fz)) +
        " m",
    );
    beacon.visible = Math.hypot(x - fx, z - fz) < 90;
    if (beacon.visible) {
      beacon.position.set(fx, world.map.height(fx, fz) + 0.12, fz);
      arrow.position.y =
        (n === 5 || n === 1 ? 2.37 : 1.47) + 0.13 * Math.sin(clock * 4);
      arrow.rotation.y = clock * 2;
    }
    return;
  }
  if (job.kind === "visit")
    return activity("Titipan tetangga  /  Masuk rumah [H] lalu sapa [E]");
  if (job.kind === "sprint") {
    job.time -= dt;
    if (job.time <= 0 || ride) {
      finish();
      return message(
        ride ? "Lomba harus jalan kaki" : "Waktu habis · coba lagi",
      );
    }
  }
  const [a, b] = job.points[0],
    dist = Math.hypot(x - a, z - b),
    cargo = isCargoJob(job.kind);
  if (
    cargo
      ? cargoArrival(job, dist, ride, speed, play.kind, play.wanted)
      : dist < 2.15 && !ride
  ) {
    job.points.shift();
    if (!job.points.length) {
      if (cargo) navigation.guide(null);
      return finish(true);
    }
    if (job.kind === "market")
      message("Pesanan diambil. Kembali ke titik awal.");
    return;
  }
  const title = cargo
    ? dist < 20
      ? job.kind === "cargo-temanggung" && (!ride || play.kind !== "van")
        ? "Kembali ke MPV untuk serah terima"
        : "Berhenti di titik antar"
      : "Antar paket ke " + job.destination
    : job.kind === "market"
      ? job.points.length === 2
        ? "Ambil jajanan di pasar"
        : "Antar ke pelanggan"
      : "Sprint " +
        (7 - job.points.length) +
        "/6  ·  " +
        Math.ceil(job.time) +
        " dtk";
  const angle = Math.atan2(a - x, z - b) + yaw;
  if (cargo && dist > 20)
    activity("Antar paket ke " + job.destination + "  ·  Ikuti GPS");
  else
    activity(
      title +
        "   " +
        "↑↗→↘↓↙←↖"[(Math.round((angle * 4) / Math.PI) + 8) % 8] +
        "  " +
        Math.round(dist) +
        " m",
    );
  if (dist < 100) {
    beacon.visible = true;
    beacon.position.set(a, world.map.height(a, b) + 0.17, b);
    arrow.position.y = 1.3 + 0.15 * Math.cos(clock * 4);
    arrow.rotation.y = clock * 2.2;
  }
}

async function teleport(a, b, name, osm, mapJump = false) {
  if (!mapDB) return;
  if (!mapJump || job?.kind !== "report") finish();
  door = null;
  const token = ++generation;
  tilt = 0;
  loading = true;
  mapBusy = false;
  keys.clear();
  release();
  $("msg").hidden = true;
  $("goal").textContent = "Memuat jalan…";
  try {
    const region = await mapDB.load(a, b);
    if (token !== generation) return;
    const hit =
      (osm && nearest(a, b, region.lines, (l) => l[10] === osm)) ||
      nearest(a, b, region.lines, (l) => l[5] >= (name ? 5 : 3)) ||
      nearest(a, b, region.lines);
    let u = hit?.x ?? a,
      v = hit?.z ?? b,
      dir = hit?.angle ?? 0;
    if (hit?.line[9]?.oneway === "-1") dir += Math.PI;

    if (name?.startsWith("Sawah ")) tilt = 0.04;
    if (name === "Sawah Magelang") {
      dir = 0.11;
      tilt = -0.083;
    }
    if (name === "Magelang") {
      u = -30.55;
      v = 52;
      dir = -0.192;
    }
    if (name === "Masjid Agung Kauman") {
      u = -33.5;
      v = 11;
      dir = 1.67;
      tilt = 0.26;
    }
    if (name === "Pasar Alun-Alun") {
      u = -24;
      v = 34;
      dir = -Math.PI / 2;
    }
    if (name === "Artos Mall") {
      u = 678;
      v = 2961;
      dir = -1.96;
    }
    if (name === "Plaza Muntilan") {
      u = 7175;
      v = 11357;
      dir = Math.PI - 0.13;
    }
    const view = [...viewpoints, ...corridor].find((h) => h.name === name);
    if (view) {
      u = view.x;
      v = view.z;
      dir = view.yaw;
      tilt = view.tilt;
    }
    const visit = name === "Borobudur" || extent(a, b) < 64;
    if (visit) {
      u = BX;
      v = BZ + 73;
      dir = 0;
    }
    if (Math.hypot(u - a, v - b) > 175) {
      u = a;
      v = b;
    }
    if (name === "Plaza Muntilan" || name === "Artos Mall") tilt = 0.28;
    world.draw(region, u, v, low, eco, profile);
    world.resetCrowd?.();
    impact.reset();
    setPanorama(visit);
    x = u;
    z = v;
    if (world.blocked(x, z)) {
      // Default to nearby clear road space even in a dense footprint.
      for (let i = 1; i <= 260; i++) {
        const tx = u + Math.cos(i * 2.4) * i * 0.35,
          tz = v + Math.sin(i * 2.4) * i * 0.35;
        if (!world.blocked(tx, tz)) {
          x = tx;
          z = tz;
          break;
        }
      }
    }
    if (name === "Rumah") {
      const homes = region.doors
        .filter((p) => !world.blocked(p.x, p.z, 0.42))
        .sort(
          (p, q) => Math.hypot(p.x - a, p.z - b) - Math.hypot(q.x - a, q.z - b),
        );
      if (homes.length) {
        door = homes[visits++ % homes.length];
        x = door.x;
        z = door.z;
        dir = door.yaw;
      }
    }
    if (mapDB.manifest.districts.includes(name)) progress.visit(name);
    updateRank();
    play.setup(x, z, false, name?.startsWith("Sawah "));
    mode(false);
    yaw = facing = dir;
    shoulder = 0;
    cameraReach = 3.64;
    lastShadow = Infinity;
    return true;
  } catch (e) {
    console.error(e);
    message("Gagal memuat area. Pilih lokasi lagi.");
  } finally {
    if (token === generation) loading = false;
  }
}
async function stream() {
  if (mapBusy || performance.now() < retryAt) return;
  const token = generation,
    a = x,
    b = z;
  mapBusy = true;
  try {
    const region = await mapDB.load(a, b);
    if (token !== generation) return;
    world.draw(region, a, b, low, eco, profile);
    lastShadow = Infinity;
  } catch (e) {
    console.error(e);
    retryAt = performance.now() + 4000;
    message("Koneksi peta terputus · mencoba lagi");
  } finally {
    if (token === generation) mapBusy = false;
  }
}
let previousLamp = null;
const lampTarget = new T.Vector3();
function followLamp(lamps, p, fallback, dt, override = null) {
  previousLamp = nearestLamp(lamps, p, previousLamp);
  lampTarget.copy(override || previousLamp || fallback);
  if (lights[0].position.distanceTo(lampTarget) > 100) lights[0].position.copy(lampTarget);
  else lights[0].position.lerp(lampTarget, 1 - Math.exp(-dt * 5));
}
const lights = [
  new T.PointLight(0xffb355, 0, 18, 1.6),
  new T.PointLight(0xffc27c, 0, 18, 1.6),
];
scene.add(...lights);
const shadowTex = paint(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#000c");
  g.addColorStop(1, "#0000");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
});
const contact = new T.Mesh(
  new T.PlaneGeometry(1.15, 1.7),
  new T.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  }),
);
contact.rotation.x = -Math.PI / 2;
scene.add(contact);
// Low-cost contact shade remains under moving actors when shadow maps are cached.
const shades = (play?.shadows || []).map(({ o, kind }) => {
  const shade = contact.clone();
  shade.scale.set(
    ...(kind === "van"
      ? [2.6, 3.1, 1]
      : kind === "bike"
        ? [1.2, 1.65, 1]
        : [0.92, 0.72, 1]),
  );
  scene.add(shade);
  return { o, shade };
});
const hero = person(scene, 0x818462),
  bike = scooter(scene, 0x343637);
for (const mob of [hero.body, bike, ...world.traffic.map((v) => v.o)])
  mob.traverse((m) => (m.castShadow = false));
hero.body.userData.shadowPriority = true;
bike.userData.shadowPriority = true;
const silhouetteFx = silhouette(scene, hero);
let lastShadow = Infinity,
  shadowPressure = false,
  fastFrames = 0;
T.DefaultLoadingManager.onLoad = () => {
  lastShadow = Infinity;
};
function quality() {
  slowFrames = fastFrames = 0;
  shadowPressure = false;
  shadowMapper.configure(profile);
  shadowLabel = "Shadow " + shadowMapper.budget().size;
  lastShadow = Infinity;
  scale = 1;
  scaleDirection = scaleSamples = 0;
  requestResize();
}
quality();
let night = false,
  manual = false,
  timeMode = "day",
  look = palettes.day;
function lighting(dark, golden = false) {
  timeMode = visualMode(dark, golden);
  look = palettes[timeMode];
  gl.toneMappingExposure=timeMode==="night"?1.28:timeMode==="golden"?1.08:1.14;
  night = timeMode === "night";
  wet.value = Number(night);
  dome.material.color.set(look.sky);
  ambient.color.set(look.ambientColor);
  ambient.groundColor.set(look.groundColor);
  ambient.intensity = geo ? look.geoAmbient : look.ambient;
  sun.color.set(look.sunColor);
  sun.intensity = geo ? look.geoSun : look.sun;
  scene.fog.color.set(look.fogColor);
  scene.fog.density = fogDensity(timeMode, geo, false, false, low);
  // Match the existing projected SRTM landscape to the sky colour.
  world.horizon?.traverse((mesh) =>
    mesh.material?.color?.set(look.horizonTint),
  );
  world.nightFx.visible = night;
  $("sun").classList.toggle("night", night);
  $("golden").setAttribute("aria-pressed", String(timeMode === "golden"));
  $("golden").textContent =
    "Cahaya sore · " + (timeMode === "golden" ? "Aktif" : "Mati");
  lights.forEach((l) => (l.intensity = night ? 89 : 0));
  nightSpot.visible = night;
  // Sun angle changed; refresh the existing shadow map once at the next frame.
  lastShadow = Infinity;
}
let engine;
function sound() {
  if (!window.AudioContext) return;
  if (!engine) {
    const ctx = new AudioContext(),
      tone = ctx.createOscillator(),
      volume = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    tone.type = "sawtooth";
    filter.frequency.value = 170;
    volume.gain.value = 0;
    tone.connect(filter).connect(volume).connect(ctx.destination);
    tone.start();
    engine = { ctx, tone, volume };
  }
  engine.ctx.resume();
}
function rev() {
  if (!engine) return;
  const { ctx, tone, volume } = engine;
  const enabled =
    ride &&
    panel.hidden &&
    !$("picker").open &&
    !$("board").open &&
    !$("postcard").open &&
    !document.hidden &&
    $("audio").ariaPressed === "true";
  tone.frequency.setTargetAtTime(
    33 + Math.abs(speed) * 3.8,
    ctx.currentTime,
    0.08,
  );
  volume.gain.setTargetAtTime(enabled ? 0.058 : 0, ctx.currentTime, 0.06);
}
$("audio").onclick = () => {
  const on = $("audio").ariaPressed !== "true";
  if (on) sound();
  $("audio").ariaPressed = String(on);
  $("audio").textContent = "Suara mesin · " + (on ? "Aktif" : "Mati");
  rev();
};
document.addEventListener("visibilitychange", rev);
$("picker").addEventListener("close", rev);
$("locate").addEventListener("click", rev);
const targets = [
  [6.45, 17, "Ambil pesanan"],
  [-1.8, -38, "Lewati gerbang"],
  [-1.8, -127, "Lintasi sawah"],
  [-1.8, -221, "Masuk Jogja"],
  [6.6, -257, "Antar ke angkringan"],
];
const keys = new Set();
let step,
  x,
  z,
  speed,
  yaw,
  phase,
  ride,
  drag = null,
  joy = null,
  dx = 0,
  dy = 0,
  facing,
  toast;
let gait = 0,
  steering = 0,
  walkX = 0,
  walkZ = 0,
  clock = 0,
  cameraReach = 3.48,
  tilt = 0;
const damp = (from, to, k, dt) => from + (to - from) * (1 - Math.exp(-k * dt));
const turnTo = (from, to, k, dt) =>
  from +
  Math.atan2(Math.sin(to - from), Math.cos(to - from)) *
    (1 - Math.exp(-k * dt));
const clamp = T.MathUtils.clamp;
function message(s) {
  clearTimeout(toast);
  $("msg").hidden = false;
  $("msg").textContent = s;
  toast = setTimeout(() => ($("msg").hidden = true), 2850);
}
function mode(on) {
  ride = on;
  speed = 0;
  yaw = 0;
  facing = 0;
  bike.visible = ride && !play?.kind;
  hero.body.visible = play?.kind !== "van";
  gait = 0;
  steering = 0;
  walkX = walkZ = 0;
  document.body.classList.toggle("riding", ride);
  $("ride").querySelector("span").textContent = ride ? "Turun" : "Naik";
  $("ride").ariaLabel = ride ? "Turun (F)" : "Naik motor (F)";

  $("brake").hidden = !ride;
  keys.delete("brake");
  $("run").querySelector("span").textContent = ride ? "Gas" : "Lari";
  $("run").querySelector("kbd").textContent = ride ? "W" : "Shift";
  $("tip").innerHTML = ride
    ? "<kbd>W</kbd><kbd>S</kbd> Gas &amp; rem <kbd>A</kbd><kbd>D</kbd> Kemudi"
    : "<kbd>WASD</kbd> Jalan <kbd>Geser</kbd> Kamera" +
      (geo ? " <kbd>J</kbd> Misi" : "");
  $("speed").classList.toggle("walk", !ride);
}
function switchMode() {
  if (job?.kind === "ojek")
    return message("Antar penumpang dulu atau batalkan lewat Aktivitas");
  if (geo) {
    if (!world.map || loading) return;
    if (panorama || inside) return;
    if (!ride && extent(x, z) < 75)
      return message("Area candi khusus pejalan kaki");
    if (ride && Math.abs(speed) > 3) return message("Pelankan kendaraan dulu");
    if (ride && play.kind) {
      const door = play.exit(x, z, facing);
      if (!door) return message("Cari ruang untuk turun");
      x = door.x;
      z = door.z;
    } else if (
      !ride &&
      occupied(
        x,
        z,
        yaw,
        "bike",
        (a, b, r) =>
          world.blocked(a, b, r) || play.parked(a, b, r) || play.busy(a, b, r),
      )
    )
      return message("Cari ruang untuk motor");
    const dir = ride ? facing : yaw;
    mode(!ride);
    facing = yaw = dir;
    return;
  }
  if (!ride) {
    if (Math.abs(x) > 10) return message("Dekati jalan untuk naik motor");
    x = -1.8;
  } else
    x =
      (step === 4 && Math.abs(z + 257) < 10) || step === 0
        ? 3.4
        : Math.sign(x || 1) * 3.4;
  mode(!ride);
}
function restart() {
  impact.reset();
  step = yaw = phase = 0;
  keys.clear();
  x = 6.18;
  z = 26;
  manual = false;
  lighting(false);
  mode(false);
  $("msg").hidden = true;
  $("menu").parentElement.hidden = false;
  $("menu").blur();
  document.querySelector("aside").hidden = true;
}
restart();
if (geo) {
  navigation
    .init()
    .then((db) => {
      mapDB = db;
      const hasTemanggung = Boolean(
        deliveryJob("cargo-temanggung", db.manifest.places),
      );
      progress.enableCargoTemanggung(hasTemanggung);
      $("temanggungJob").hidden = !hasTemanggung;
      const locationName =
        new URLSearchParams(location.search).get("lokasi") ??
        (globalThis.lintasTiles ? "Borobudur" : "Magelang");
      const hub = db.hubs.find((h) => h.name === locationName) || db.hubs[0];
      return teleport(hub.x, hub.z, hub.name, hub.osm);
    })
    .catch((err) => {
      console.error(err);
      $("goal").textContent = "Gagal memuat peta · muat ulang";
    });
}
$("deleteSave").onclick = () => {
  $("erase").showModal();
};
$("eraseNo").onclick = () => $("erase").close();
$("eraseYes").onclick = () => {
  $("erase").close();
  progress.reset();
  updateRank();
  play.setup(x, z, true);
  $("reset").click();
};
$("reset").onclick = () => {
  if (geo && play.wanted) {
    message("Selesaikan pengejaran dulu");
    return;
  }
  restart();
  if (geo) {
    play.setup(x, z);
    if (mapDB) navigation.guide(null);
  }
  if (geo) teleport(0, 0, "Magelang");
};
$("ride").onclick = switchMode;
function seize() {
  if (!geo || ride || panorama || loading || !world.map) return;
  const car = play.enter(x, z);
  if (!car) return;
  x = car.x;
  z = car.z;
  mode(true);
  facing = yaw = car.yaw;
}
$("seize").onclick = seize;
$("speak").onclick = speak;
$("rob").onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId);
  keys.add("rob");
};
$("rob").onlostpointercapture = () => keys.delete("rob");
$("locate").addEventListener(
  "click",
  (e) => {
    if (play?.wanted) {
      e.stopImmediatePropagation();
      message("Selesaikan pengejaran dulu");
    } else {
      keys.clear();
      release();
    }
  },
  true,
);
$("sun").onclick = $("time").onclick = () => {
  manual = true;
  lighting(!night);
};
$("golden").onclick = () => {
  manual = true;
  lighting(false, timeMode !== "golden");
};
$("quality").onchange = () => {
  preference = $("quality").value;
  setPref("lj-quality", preference);
  applyProfile(preference === "auto" ? auto() : preference);
};
function applyProfile(value) {
  profile = value;
  low = value !== "high";
  eco = value === "eco";
  fps = 0;
  frames = total = 0;
  quality();
  if (geo && world.map) {
    lighting(night, timeMode === "golden");
    stream();
  }
}
$("full").hidden = !document.fullscreenEnabled;
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    message("Layar penuh tidak tersedia di jendela ini");
  }
};
document.addEventListener("fullscreenchange", () => {
  $("full").textContent = document.fullscreenElement
    ? "Keluar layar penuh"
    : "Layar penuh";
});
const panel = document.querySelector("aside");
$("menu").onclick = $("close").onclick = () => {
  panel.hidden = !panel.hidden;
  showMetrics();
  keys.clear();
  release();
  rev();
};
if (geo) {
  const take = postcard({
    gl,
    scene,
    cam,
    progress,
    subject: hero.body,
    contact,
    shadow: silhouetteFx.mesh,
    beacon,
    arrows: guideRoad,
    notify: message,
    updateRank,
    brief(stop, dark) {
      if (job?.kind !== "report") return;
      const text = job.shoot(stop, dark, yaw);
      if (!job.shots.length) finish(true);
      return text;
    },
  });
  $("camera").onclick = () => {
    if (
      !world.map ||
      inside ||
      loading ||
      !panel.hidden ||
      document.querySelector("dialog[open]")
    )
      return;
    keys.clear();
    release();
    take(x, z, night, ride);
    rev();
  };
  $("postcard").addEventListener("close", () => {
    rev();
  });
}
onkeydown = (e) => {
  if ($("postcard").open) {
    if (e.code === "KeyP" && !e.repeat) $("postcard").close();
    return;
  }
  if ($("erase").open) return;
  if ($("board").open) {
    if (e.code === "KeyJ" && !e.repeat) $("board").close();
    return;
  }
  if (inside) {
    if (!e.repeat && (e.code === "KeyH" || e.code === "Escape")) visitHouse();
    else if (!e.repeat && e.code === "KeyE") speak();
    else keys.add(e.code);
    return;
  }
  if ($("picker").open) {
    if (e.code === "KeyM" && !e.repeat && e.target.tagName !== "INPUT")
      $("picker").close();
    return;
  }
  if (e.code === "KeyP" && geo && !e.repeat) return $("camera").click();
  if (e.code === "KeyM" && geo && panel.hidden) {
    $("locate").click();
    return;
  }
  if (e.code === "Escape") $("menu").click();
  if (!panel.hidden) return;
  if (geo && !e.repeat && e.code === "KeyQ") return punch();
  if (geo && !e.repeat && e.code === "Digit1") return reply(1);
  if (geo && !e.repeat && e.code === "Digit2") return reply(2);
  if (geo && !e.repeat && e.code === "KeyJ") return $("jobs").click();
  if (geo && !e.repeat && e.code === "KeyH") return visitHouse();
  if (e.code === "KeyF" && !e.repeat) switchMode();
  if (e.code === "KeyE" && !e.repeat) speak();
  if (e.code === "KeyB" && !e.repeat) play?.order();
  if (e.code === "KeyG" && !e.repeat) seize();
  keys.add(e.code);
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  release();
};
gl.domElement.onpointerdown = (e) => {
  drag = [e.pointerId, e.clientX, e.clientY];
  e.target.setPointerCapture(e.pointerId);
};
gl.domElement.onpointermove = (e) => {
  if (drag?.[0] === e.pointerId) {
    if (panorama) orbit -= (e.clientX - drag[1]) * 0.006;
    else yaw -= (e.clientX - drag[1]) * 0.006;
    if (!panorama)
      tilt = clamp(tilt + (e.clientY - drag[2]) * 0.003, -0.35, 0.56);
    drag[2] = e.clientY;
    drag[1] = e.clientX;
  }
};
gl.domElement.onlostpointercapture = () => (drag = null);
const pad = $("pad");
function stick(e) {
  if (joy !== e.pointerId) return;
  const r = pad.getBoundingClientRect();
  dx = (e.clientX - r.left - r.width / 2) / Math.min(38, r.width * 0.39);
  dy = (e.clientY - r.top - r.height / 2) / Math.min(38, r.width * 0.39);
  const len = Math.max(1, Math.hypot(dx, dy));
  dx /= len;
  dy /= len;
  pad.firstElementChild.style.transform =
    "translate(" + dx * r.width * 0.29 + "px," + dy * r.width * 0.29 + "px)";
}
function release() {
  joy = null;
  dx = dy = 0;
  pad.firstElementChild.style.transform = "";
}
pad.onpointerdown = (e) => {
  joy = e.pointerId;
  pad.setPointerCapture(joy);
  stick(e);
};
pad.onpointermove = stick;
pad.onlostpointercapture = release;
for (const key of ["run", "brake"]) {
  const control = $(key);
  control.onpointerdown = (e) => {
    control.setPointerCapture(e.pointerId);
    keys.add(key);
  };
  control.onlostpointercapture = () => keys.delete(key);
}
const vec = new T.Vector3();
function blocked(u, v, r = 0.28) {
  if (u < -9 || u > (v > -40 && v < 40 ? 42 : 9) || v > 39 || v < -299)
    return true;
  return world.walls.some(
    ([a, b, w, d]) => Math.abs(u - a) < w + r && Math.abs(v - b) < d + r,
  );
}
let energy = 1,
  tired = false;
function move(dt) {
  const side = clamp(
    dx +
      Number(keys.has("KeyD") || keys.has("ArrowRight")) -
      Number(keys.has("KeyA") || keys.has("ArrowLeft")),
    -1,
    1,
  );
  const input = clamp(
    -dy +
      Number(keys.has("KeyW") || keys.has("ArrowUp")) -
      Number(keys.has("KeyS") || keys.has("ArrowDown")),
    -1,
    1,
  );
  const braking = ride && keys.has("brake");
  const gas = ride && keys.has("run");
  const forward = braking ? 0 : gas ? 1 : input;
  let boost =
    (keys.has("run") && (!ride || input > 0.65)) || keys.has("ShiftLeft");
  const len = Math.hypot(side, forward);
  if (geo) {
    // Keep timed foot races independent from stamina left before the start.
    const draining =
      !ride &&
      !panorama &&
      job?.kind !== "sprint" &&
      boost &&
      !tired &&
      len > 0.1;
    const old = energy;
    energy = clamp(energy + dt * (draining ? -1 / 32 : 1 / 9), 0, 1);
    if (energy <= 0) tired = true;
    if (energy >= 0.32) tired = false;
    if (tired && !ride && job?.kind !== "sprint") boost = false;
    if (old !== energy) $("energy").style.transform = "scaleX(" + energy + ")";
  }
  clock += dt;
  breeze.value = clock;
  const van = play?.kind === "van";
  const oldX = x,
    oldZ = z;
  steering = damp(steering, side, 9, dt);
  if (geo) {
    if (panorama && len > 0.08) setPanorama(false);
    let turn = 0;
    if (ride) {
      const target =
        forward * (forward < 0 ? 5 : boost ? (van ? 20 : 22) : van ? 13 : 15);
      const coast = !forward && !braking ? 4 : 14;
      speed += clamp(target - speed, -dt * coast, dt * (van ? 5.8 : 8));
      turn =
        -steering *
        dt *
        clamp(speed / 2.5, -1, 1) *
        clamp(2.6 - Math.abs(speed) * 0.065, 1.1, 2.6) *
        (van ? 0.6 : 1);
      if (job?.kind === "ojek" && passenger.boarding) {
        speed = 0;
        turn = 0;
      }
      walkX = -Math.sin(facing + turn) * speed;
      walkZ = -Math.cos(facing + turn) * speed;
    } else {
      const rate = (boost ? 5.7 : 2.6) / Math.max(1, len);
      const along = forward * Math.cos(yaw) + side * Math.sin(yaw);
      const across = side * Math.cos(yaw) - forward * Math.sin(yaw);
      walkX = damp(walkX, across * rate, len ? 9.7 : 14, dt);
      walkZ = damp(walkZ, -along * rate, len ? 9.7 : 14, dt);
      if (len > 0.08)
        turn =
          turnTo(facing, yaw + Math.atan2(-side, forward), 10, dt) - facing;
    }
    let bump;
    const canNotEnter = (a, b, r) => {
      if (
        world.blocked(a, b, r) ||
        Math.hypot(a - farmer[0], b - farmer[1]) < r + 0.3 ||
        (world.errand &&
          Math.hypot(a - world.errand.client.x, b - world.errand.client.z) <
            r + 0.32) ||
        (job?.kind === "ojek" && passenger.blocked(a, b, r)) ||
        play.parked(a, b, r) ||
        (ride && extent(a, b) < 68) ||
        Math.abs(deck(a, b) - deck(x, z)) > 0.61
      )
        return true;
      for (const item of world.vehicles) {
        if (item.o.visible && touches(item.o, item.kind, a, b, r)) {
          if (
            !touches(item.o, item.kind, x, z, r) ||
            Math.hypot(a - item.o.position.x, b - item.o.position.z) <
              Math.hypot(x - item.o.position.x, z - item.o.position.z)
          ) {
            bump = item.o;
            return true;
          }
        }
      }
      for (const { body: o } of world.walkers) {
        if (
          o.visible &&
          touches(o, "walk", a, b, r) &&
          Math.hypot(a - o.position.x, b - o.position.z) <
            Math.hypot(x - o.position.x, z - o.position.z)
        ) {
          bump = o;
          return true;
        }
      }
      return false;
    };
    const moved = sweep(
      x,
      z,
      facing,
      walkX * dt,
      walkZ * dt,
      turn,
      ride ? play.kind || "bike" : null,
      canNotEnter,
    );
    if (bump) {
      impact.strike(bump, walkX, walkZ);
      if (
        ride &&
        Math.abs(speed) > 5 &&
        world.walkers.some((w) => w.body === bump)
      )
        play.report(x, z);
    }
    x = moved.x;
    z = moved.z;
    facing = moved.angle;
    if (ride) {
      if (moved.stopped) speed = 0;
      if (!drag) yaw = turnTo(yaw, facing, 7, dt);
    } else phase += Math.hypot(x - oldX, z - oldZ) * (boost ? 2.57 : 3.74);
    if (
      Math.max(Math.abs(x - world.cx), Math.abs(z - world.cz)) >
      world.refreshDistance
    )
      stream();
  } else if (ride) {
    const target = forward < 0 ? forward * 5 : boost ? 19 : forward * 14;
    speed += clamp(target - speed, -dt * 13, dt * 7);
    if (!drag) yaw *= Math.exp(-dt * 5);
    const dir = Math.sign(speed);
    facing = T.MathUtils.lerp(
      facing,
      -side * 0.33 * dir,
      1 - Math.exp(-dt * 6),
    );
    x = clamp(x + side * Math.min(5, Math.abs(speed) * 0.62) * dt, -3.53, 3.53);
    z = clamp(z - speed * dt * Math.cos(slope(z)), -298, 38);
    if ((z === -298 && speed > 0) || (z === 38 && speed < 0)) speed = 0;
  } else {
    speed = 0;
    if (len > 0.08) {
      facing = turnTo(facing, yaw + Math.atan2(-side, forward), 16, dt);
      const dist = Math.min(1, len) * (boost ? 5.4 : 2.45) * dt;
      const u = x - Math.sin(yaw + Math.atan2(-side, forward)) * dist,
        v = z - Math.cos(yaw + Math.atan2(-side, forward)) * dist;
      if (!blocked(u, z)) x = u;
      if (!blocked(x, v)) z = v;
      phase += dist * (boost ? 2.57 : 3.74);
    }
  }
  const p = hero.body.position,
    ground = geo ? world.map.height(x, z) + deck(x, z) : pavement(x, z);
  p.set(geo ? x : x + bend(z), ground, z);
  const reaction = impact.tick(dt);
  gait = damp(
    gait,
    ride
      ? 0
      : Math.min(
          boost ? 1 : 0.68,
          Math.hypot(x - oldX, z - oldZ) / Math.max(0.001, dt) / 3.8,
        ),
    12,
    dt,
  );
  const bendDown = carrying > 0 ? Math.sin((carrying / 0.68) * Math.PI) : 0;
  hero.pose(
    phase,
    gait,
    ride,
    reaction,
    1,
    carrying ? "reach" : play?.gesture,
    carrying ? bendDown : play?.weight,
    clock,
  );
  const player = {
    x: p.x,
    y: p.y,
    z: p.z,
    ride,
    yaw: facing,
    kind: ride ? play?.kind || "bike" : null,
  };
  function brake(kind) {
    if (ride) speed *= 0.23;
    message(
      kind === "Pejalan kaki"
        ? ride
          ? "Awas pejalan kaki!"
          : "Permisi!"
        : "Benturan · " + kind,
    );
  }
  hero.body.rotation.set(
    -bendDown * 0.29,
    facing + (ride && !geo ? slope(z) : 0),
    ride
      ? geo
        ? -steering * 0.21 * Math.min(1, Math.abs(speed) / 7)
        : facing * 0.52
      : -steering * gait * 0.04,
    "YXZ",
  );
  bike.position.copy(p);
  bike.rotation.copy(hero.body.rotation);
  contact.visible = !play?.kind;
  contact.scale.set(ride ? 1.2 : 1, ride ? 1.6 : 1, 1);
  contact.position.set(p.x, p.y + 0.027, z);
  contact.rotation.z = hero.body.rotation.y;
  let dir = yaw + (ride && !geo ? slope(z) : 0),
    sin = Math.sin(dir),
    cos = Math.cos(dir);
  let r = van ? 7.65 : ride ? 4.72 : 3.64;
  if (!ride || geo)
    for (let l = 0.62; l < r; l += 0.18) {
      if (
        geo
          ? world.blocked(p.x + l * sin, z + l * cos, 0.12)
          : blocked(p.x + l * sin - bend(z + l * cos), z + l * cos, 0.1)
      ) {
        r = l - 0.08;
        break;
      }
    }
  cameraReach = Math.min(r, damp(cameraReach, r, 7, dt));
  r = cameraReach;
  // Falling back to an eye-level view keeps the avatar out of the lens in narrow alleys.
  if (geo && !ride) hero.body.visible = r > 1.21 && !panorama;
  const visiting = geo && extent(x, z) < 96;
  const stairs = visiting && extent(x, z) < 66 && extent(x, z) > 25;
  const eye = geo
    ? world.map.height(p.x + sin * r, z + cos * r) +
      deck(p.x + sin * r, z + cos * r)
    : ground;
  const climb = stairs ? clamp(ground - eye, -1.8, 1.8) : 0;
  const cameraHeight = stairs
    ? Math.max(eye + 1.48, ground + 0.36)
    : Math.max(ground - 0.14, eye) +
      (van ? 3.32 : ride ? 2.12 : 1.68) +
      Math.max(0, -tilt * r);
  shoulder = damp(
    shoulder,
    !ride && (play?.nearby || job?.kind === "harvest")
      ? 0.98
      : geo && !ride && !panorama
        ? 0.32
        : 0,
    6,
    dt,
  );
  let offset = shoulder;
  if (geo && offset > 0.01) {
    for (let l = 0.25; l <= r + 0.24; l += 0.24) {
      if (
        world.blocked(
          p.x + sin * l + (cos * offset * l) / r,
          z + cos * l - (sin * offset * l) / r,
          0.16,
        )
      ) {
        offset = 0;
        break;
      }
    }
  }
  cam.position.set(
    p.x + sin * r + cos * offset,
    cameraHeight,
    z + cos * r - sin * offset,
  );
  cam.lookAt(
    p.x - sin * 3,
    ground +
      tilt * 3 +
      (van
        ? 1.01
        : ride
          ? 0.95
          : stairs
            ? 1.44 + climb * 0.42
            : visiting
              ? 1.61
              : 1.33),
    z - cos * 3,
  );
  if (geo) {
    if (!visiting && panorama) setPanorama(false);
    $("visit").hidden = !visiting || ride || play.wanted;
    $("ride").hidden = job?.kind === "ojek" || (extent(x, z) < 75 && !ride);
    const next = extent(x, z) < 30 ? "Ke pelataran" : "Ke stupa";
    if ($("summit").textContent !== next) $("summit").textContent = next;
    scene.fog.density = fogDensity(timeMode, true, visiting, panorama, low);
    if (panorama) {
      const distance = cam.aspect < 1 ? Math.min(202, 93 / cam.aspect) : 116;
      cam.position.set(
        BX + distance * Math.sin(orbit),
        BASE + (cam.aspect < 1 ? 107 : 73),
        BZ + distance * Math.cos(orbit),
      );
      cam.lookAt(BX, BASE + 4, BZ);
    }
  }
  cam.updateMatrixWorld();
  dome.position.copy(cam.position);
  for (const { o, start, end } of world.chunks)
    o.visible = z > start - (low ? 48 : 92) && z < end + (low ? 48 : 92);
  if (geo) {
    silhouetteFx.update(
      world.map.height,
      clock,
      !shadowMapper.active(hero.body) &&
        !night &&
        !visiting &&
        !ride &&
        hero.body.visible,
      look.solar,
    );
    world.horizon.position.copy(p);
    if (panorama) world.horizon.position.set(BX, BASE, BZ);
    if (!night) {
      ambient.intensity = visiting ? look.templeAmbient : look.geoAmbient;
      sun.intensity = visiting ? look.templeSun : look.geoSun;
    }
    world.horizon.visible = !night;
    world.animate(dt, x, z, impact, player, brake);
    if (
      play.update(
        dt,
        { ...player, yaw: facing, lean: hero.body.rotation.z },
        keys.has("KeyR") || keys.has("rob"),
        panorama,
      )
    ) {
      navigation.guide(null);
      teleport(0, 0, "Magelang").then((ok) => {
        if (ok) message("Tertangkap · uang disita");
      });
      return;
    }
    for (const { o, shade } of shades) {
      shade.visible = o.visible;
      if (o.visible) {
        shade.position.copy(o.position);
        shade.position.y += 0.048;
        shade.rotation.z = o.rotation.y;
      }
    }
    if (night) {
      const courtyard = Math.hypot(x - 154, z - 130) < 43;
      followLamp(world.lamps, p, new T.Vector3(x, ground + 6, z), dt,
        courtyard ? new T.Vector3(154, world.map.height(154, 134) + 5.2, 131) : null);
      lights[0].intensity = damp(lights[0].intensity, courtyard ? 235 : 89, 5, dt);
      lights[1].position.set(
        x - 3 * Math.sin(facing),
        ground + 2.6,
        z - 3 * Math.cos(facing),
      );
      lights[1].intensity = ride ? 44 : 12;
    }
    return;
  }
  for (const actor of world.locals) {
    const o = actor.body;
    o.visible = Math.abs(z - actor.z) < (low ? 23 : 43);
    o.position.set(actor.x, 0.12, actor.z);
    o.rotation.y = actor.yaw;
    const t = impact.clock(o, dt);
    actor.pose(t * 0.82, 0.04);
    if (impact.respond(o, "walk", player, dt, actor.pose))
      brake("Pejalan kaki");
  }
  for (const v of world.traffic) {
    const timer = impact.clock(v.o, dt);
    v.z += v.s * Math.max(0, Math.min(dt, timer - (v.timer ?? 0))) * 8.4;
    v.timer = timer;
    if (v.z > 40) v.z = -302;
    if (v.z < -302) v.z = 40;
    v.o.visible = Math.abs(v.z - z) < (low ? 35 : 92);
    const dz = Math.abs(v.z - z);
    const avoid =
      clamp((19 - dz) / 13, 0, 1) *
      clamp((2.5 - Math.abs(v.s * 2.12 - x)) * 1.6, 0, 1);
    v.offset = T.MathUtils.lerp(
      v.offset,
      -v.s * avoid * 2.6,
      1 - Math.exp(-dt * 9),
    );
    v.o.position.set(v.s * 2.12 + v.offset + bend(v.z), 0, v.z);
    v.o.rotation.set(0, (v.s === 1 ? Math.PI : 0) + slope(v.z), 0, "YXZ");
    if (impact.respond(v.o, v.kind, player, dt))
      brake(v.kind === "van" ? "Angkot" : "Motor");
  }
  if (!manual && night !== z < -208) lighting(z < -208);
  if (night) {
    followLamp(world.lamps, p, new T.Vector3(x, ground + 6, z), dt);
    lights[1].position.set(
      7 + bend(z),
      3.1,
      z > -50 ? (z > -4 ? 18 : -26) : Math.round((z + 2) / 32) * 32 - 2,
    );
  }
}
function hud() {
  if (geo) {
    navigation.update(x, z, yaw, performance.now());
    guideRoad(navigation.path, world.map);
    $("speed").textContent = ride
      ? Math.round(Math.abs(speed) * 3.6) + " km/jam"
      : look.label;
    return;
  }
  $("place").textContent =
    z < -210
      ? "Angkringan Jogja"
      : z < -50
        ? "Sawah Muntilan"
        : "Alun-Alun Magelang";
  $("speed").textContent = ride
    ? Math.round(Math.abs(speed) * 3.6) + " km/jam"
    : look.label;
  const target = targets[step];
  $("marker").hidden = !target;
  $("step").textContent = target ? "0" + (step + 1) : "✓";
  $("goal").textContent = target?.[2] || "Pesanan sampai · Jelajah bebas";
  $("dist").textContent = "";
  document.querySelector("i").style.width = (step / targets.length) * 100 + "%";
  if (!target) return;
  const [u, v] = target,
    d = Math.hypot(u - x, v - z);
  const a =
    Math.atan2(u + bend(v) - hero.body.position.x, z - v) +
    yaw +
    (ride && !geo ? slope(z) : 0);
  $("dist").textContent =
    "↑↗→↘↓↙←↖"[(Math.round((a * 4) / Math.PI) + 8) % 8] +
    " " +
    Math.ceil(d) +
    " m";
  vec
    .set(
      step === 0 || step === 4 ? 8 : u + bend(v),
      step === 0 || step === 4 ? 2.94 : 4,
      v,
    )
    .project(cam);
  $("marker").hidden =
    vec.z > 1 || vec.z < 0 || Math.abs(vec.x) > 1 || Math.abs(vec.y) > 1;
  $("marker").style.left =
    ((vec.x + 1) * innerWidth) / 2 - innerWidth * 0.026 + "px";
  $("marker").style.top =
    ((1 - vec.y) * innerHeight) / 2 - clamp(innerHeight * 0.03, 14, 30) + "px";
  if (ride && !step && Math.abs(v - z) < 10)
    $("goal").textContent = "Turun · ambil pesanan";
  if (ride && step === 4 && Math.abs(v - z) < 10)
    $("goal").textContent = "Turun · jalan ke gerobak";
  if (
    step === 0 || step === 4
      ? d < 1.95 && !ride
      : Math.abs(z - v) < 3 && Math.abs(x) < 8
  ) {
    step++;
    message(
      [
        "Pesanan diambil · Tekan F atau Naik motor",
        "Menuju Muntilan",
        "Lanjut ke Jogja",
        "Turun dekat gerobak di kanan jalan",
        "Pesanan sampai! Rute selesai.",
      ][step - 1],
    );
  }
}
let last = 0,
  total = 0,
  frames = 0;
function frame(t) {
  if (
    !panel.hidden ||
    document.hidden ||
    $("picker").open ||
    $("board").open ||
    $("postcard").open ||
    (geo && (!world.map || loading))
  ) {
    last = t;
    return;
  }
  const elapsed = t - last;
  if (low && elapsed < (eco ? 30 : 22)) return;
  last = t;
  const dt = Math.min(0.09, elapsed / 1000);
  // Canvas resize clears its drawing buffer. Resize only immediately BEFORE
  // drawing a frame, never after render or while a loading/menu screen pauses it.
  if (resizePending) resize();
  if (inside) {
    room.tick(
      dt,
      dx +
        Number(keys.has("KeyD") || keys.has("ArrowRight")) -
        Number(keys.has("KeyA") || keys.has("ArrowLeft")),
      -dy +
        Number(keys.has("KeyW") || keys.has("ArrowUp")) -
        Number(keys.has("KeyS") || keys.has("ArrowDown")),
    );
    room.shadows?.(gl, profile, t, shadowPressure);
    gl.render(room.scene, room.cam);
    return;
  }
  move(dt);
  if (geo && !loading) updateJob(dt);
  hud();
  rev();
  const p = hero.body.position;
  const shadowActors = [
    hero.body,
    bike,
    ...(play?.shadows || []).map((s) => s.o),
    ...world.traffic.map((v) => v.o),
    ...world.locals.map((v) => v.body),
    customer?.body,
    passenger?.body,
    ...(worker?.shadowActors || []),
  ];
  const shadowCenter = panorama ? { x: BX, y: BASE + 9, z: BZ } : p;
  shadowMapper.update(
    t,
    shadowCenter,
    look.solar,
    shadowActors,
    lastShadow === Infinity,
    panorama,
    night,
    lights[0].position,
  );
  lastShadow = p.z;
  contact.material.opacity = 0.55;
  // Actual moving silhouette replaces the old player decal when selected.
  if (shadowMapper.active(hero.body)) silhouetteFx.mesh.visible = false;
  gl.render(scene, cam);
  // Catch severely GPU-bound frames as well as moderate sustained slowdown.
  slowFrames = elapsed > 100 ? slowFrames + 1 : 0;
  fastFrames = elapsed < 55 ? fastFrames + 1 : 0;
  if (slowFrames >= 8 && !shadowPressure) {
    shadowPressure = true;
    shadowMapper.configure(profile, true);
    shadowLabel = "Shadow " + shadowMapper.budget().size + " · Adaptif";
    lastShadow = Infinity;
    showMetrics();
  } else if (shadowPressure && fastFrames >= 120) {
    shadowPressure = false;
    shadowMapper.configure(profile);
    shadowLabel = "Shadow " + shadowMapper.budget().size;
    lastShadow = Infinity;
    showMetrics();
  }
  if (elapsed < 500) {
    total += elapsed;
    frames++;
  }
  if (frames >= 45) {
    const ms = total / frames;
    fps = Math.round(1000 / ms);
    if (preference === "auto" && !eco && ms > 60) {
      applyProfile(
        profile === "high"
          ? "balanced"
          : profile === "balanced"
            ? "low"
            : "eco",
      );
      return;
    }
    if (low) {
      // Prevent rapid resolution oscillation and blank frames during adjustment.
      const direction = ms > 62 ? -1 : ms < 32 ? 1 : 0;
      scaleSamples = direction && direction === scaleDirection ? scaleSamples + 1 : 1;
      scaleDirection = direction;
      if (direction && scaleSamples >= (direction < 0 ? 2 : 4)) {
        const next = clamp(scale + direction * 0.06, profiles[profile].minScale, 1);
        if (next !== scale) { scale = next; requestResize(); }
        scaleSamples = 0;
      }
    }
    frames = total = 0;
  }
}
gl.setAnimationLoop(frame);
