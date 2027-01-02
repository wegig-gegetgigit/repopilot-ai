import { residents } from "./residents.js";
import { strikes, inReach } from "./encounters.js";
import { car, names } from "./cars.js";
import { person, scooter, angkot } from "./people.js";
import { nearest } from "./geography.js";
import { extent, deck } from "./borobudur.js";
import { touches, occupied } from "./collision.js";

const $ = (id) => document.getElementById(id);
const distance = (x, z, p) => Math.hypot(x - p.x, z - p.z);
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
const label = (v) => names[v.model] || (v.kind === "van" ? "angkot" : "motor");
export function activities(scene, world, message, progress) {
  const vendors = [
    0x976044, 0x568075, 0xc49967, 0x715680, 0x9c4239, 0x80814e, 0x984523,
    0x387981, 0x486e4f, 0x60473c,
  ].map((color, i) => {
    const actor = person(scene, color, 10 + i);
    actor.body.visible = false;
    actor.body.traverse((m) => (m.castShadow = false));
    return actor;
  });
  const officer = person(scene, 0x5e645d, 7);
  officer.body.visible = false;
  world.officer = officer.body;
  const fleet = [
    { kind: "bike", o: scooter(scene, 0x92271c) },
    { kind: "van", o: angkot(scene) },
    ...names.map((_, model) => ({ kind: "van", model, o: car(scene, model) })),
  ];
  for (const { o } of [...fleet, { o: officer.body }]) {
    o.visible = false;
    o.traverse((m) => (m.castShadow = false));
  }
  let active = null,
    near = null,
    personNear = null,
    hold = 0,
    cash = progress.cash,
    alert = 0,
    duration = 0,
    delay = 0,
    age = 0,
    chat = 0;
  let district = "",
    level = 0,
    cooldown = 0;
  const identity = (actor) => district + "/" + world.walkers.indexOf(actor);
  const taken = new Set(),
    trail = [];
  const all = () => [...fleet, ...world.vehicles];
  function clear() {
    alert = duration = delay = level = cooldown = 0;
    $("stars").hidden = true;
    trail.length = 0;
    officer.body.visible = false;
  }
  function setup(x, z, reset = false, skipParking = false) {
    active = near = personNear = stall = null;
    $("buy").hidden = true;
    district = Math.round(x / 250) + "," + Math.round(z / 250);
    $("wallet").hidden = true;
    for (const id of ["speak", "rob", "seize"]) $(id).hidden = true;
    hold = chat = 0;
    endTalk();
    fists.reset();
    clear();
    if (reset) {
      cash = progress.cash;
      taken.clear();
      memory.clear();
    }
    for (const w of world.walkers) {
      w.gesture = w.point = w.flinch = w.flee = 0;
      w.running = false;
      w.alarmed = false;
    }
    for (const v of world.vehicles) {
      v.o.userData.claimed = false;
      v.o.visible = false;
    }
    for (const v of fleet) {
      v.o.visible = false;
      v.owned = false;
    }
    if (skipParking || !world.map || extent(x, z) < 96) return;
    const road = nearest(
      x,
      z,
      world.map.lines,
      (l) => l[5] >= 4.2 && Math.hypot(l[2] - l[0], l[3] - l[1]) > 12,
    );
    if (!road || road.d > 45) return;
    const { line, angle } = road;
    const dir = angle + (line[9]?.oneway === "-1" ? Math.PI : 0);
    const side =
      (x - road.x) * Math.cos(dir) - (z - road.z) * Math.sin(dir) >= 0 ? 1 : -1;
    for (const v of fleet) {
      if (v.model !== undefined && road.d < 1.5) continue;
      const van = v.kind === "van";
      for (const f of van ? [8, -11, 21, -25, 32] : [0, 3.8, -4, 6]) {
        const offset = side * (line[5] / 2 - (van ? 1.05 : 0.53));
        const u = road.x + offset * Math.cos(dir) - f * Math.sin(dir),
          b = road.z - offset * Math.sin(dir) - f * Math.cos(dir);
        if (
          Math.hypot(x - u, z - b) < (van ? 3 : 1.55) ||
          Math.hypot(u - 16481.68, b - 33834.2) < 32 ||
          (van && Math.hypot(u - 16348, b - 34955) < 24) ||
          occupied(
            u,
            b,
            dir,
            v.kind,
            (a, b, r) => world.blocked(a, b, r) || parked(a, b, r),
          )
        )
          continue;
        v.o.position.set(u, world.map.height(u, b), b);
        v.o.rotation.set(0, dir, 0, "YXZ");
        v.o.visible = true;
        break;
      }
    }
  }
  function parked(x, z, r, except) {
    return fleet.some(
      (v) =>
        v !== active &&
        v !== except &&
        v.o.visible &&
        touches(v.o, v.kind, x, z, r),
    );
  }
  world.playParked = parked;
  let stall = null;
  function order() {
    if (!stall) return;
    if (world.errand) {
      if (alert) return message("Tunggu sampai pengejaran selesai");
      if (!world.errand.collect(stall.name))
        return message("Lapak ini tidak ada di sisa daftar.");
      stall.greeting = chat = 1.5;
      message(
        stall.name +
          " sudah dibungkus · " +
          (world.errand.items.size
            ? "Sudah dibayar Bu Ratih"
            : "Kembali ke gerbang pasar"),
      );
      return;
    }
    if (cash < stall.price) {
      message(stall.name + " · " + rupiah(stall.price) + " · " + stall.menu);
    } else {
      cash -= stall.price;
      progress.balance(cash);
      message("Matur nuwun! " + stall.name + " · −" + rupiah(stall.price));
    }
    chat = 1.45;
    stall.greeting = 1.9;
  }
  $("buy").onclick = order;
  function visiblePath(x, z, p) {
    const n = Math.ceil(distance(x, z, p) / 0.23);
    for (let i = 1; i < n; i++)
      if (world.blocked(x + ((p.x - x) * i) / n, z + ((p.z - z) * i) / n, 0.09))
        return false;
    return true;
  }
  function closest(list, point, x, z, limit) {
    let best = null;
    for (const item of list) {
      const model = point(item);
      if (!model.visible) continue;
      const d = distance(x, z, model.position);
      if (d > limit || !visiblePath(x, z, model.position)) continue;
      best = item;
      limit = d;
    }
    return best;
  }
  function crime(x, z, amount) {
    level = Math.min(5, level + (amount >= 12 ? 2 : 1));
    duration = 6 + level * 9;
    alert = duration;
    if (officer.body.visible || delay) return;
    delay = 3.7 - level * 0.36;
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        u = x + Math.sin(a) * 13,
        v = z + Math.cos(a) * 13;
      if (!visiblePath(x, z, { x: u, z: v }) || world.blocked(u, v)) continue;
      officer.body.position.set(u, world.map.height(u, v), v);
      trail.push({ x, z });
      return;
    }
    officer.body.position.set(x, world.map.height(x, z), z);
    trail.push({ x, z });
  }
  function enter(x, z) {
    if (!near || !near.o.visible || distance(x, z, near.o.position) > 3.25)
      return;
    const vehicle = near;
    const pos = vehicle.o.position,
      yaw = vehicle.o.rotation.y;
    if (
      occupied(
        pos.x,
        pos.z,
        yaw,
        vehicle.kind,
        (a, b, r) => world.blocked(a, b, r) || parked(a, b, r, vehicle),
      )
    )
      return message("Ruang kendaraan terlalu sempit");
    active = fleet.find(
      (v) => v.kind === vehicle.kind && v.model === vehicle.model,
    );
    if (vehicle !== active) {
      vehicle.o.userData.claimed = true;
      vehicle.o.visible = false;
      active.owned = false;
    }
    if (!active.owned) {
      crime(x, z, 6);
      message("Kamu mengambil " + label(active) + " · warga melapor");
    }
    active.o.visible = true;
    active.owned = true;
    near = null;
    hold = 0;
    return { x: pos.x, z: pos.z, yaw };
  }
  function busy(a, b, r) {
    return (
      world.vehicles.some(
        (v) => v.o.visible && touches(v.o, v.kind, a, b, r),
      ) ||
      (world.errand && distance(x, z, world.errand.client) < r + 0.32) ||
      world.walkers.some(
        (w) => w.body.visible && touches(w.body, "walk", a, b, r),
      )
    );
  }
  function exit(x, z, yaw) {
    if (!active) return;
    for (const f of [0, 0.7, -0.7, 1.6, -1.6])
      for (const side of [1, -1]) {
        const offset = (active.kind === "van" ? 1.46 : 0.94) * side;
        const a = x + Math.cos(yaw) * offset + Math.sin(yaw) * f,
          b = z - Math.sin(yaw) * offset + Math.cos(yaw) * f;
        if (
          world.blocked(a, b) ||
          parked(a, b, 0.3) ||
          !visiblePath(x, z, { x: a, z: b }) ||
          busy(a, b, 0.3)
        )
          continue;
        active = null;
        return { x: a, z: b };
      }
  }
  const fists = strikes();
  let partner = null,
    chatTime = 0;
  // A relationship is local to a pedestrian slot in this neighbourhood.
  const memory = new Map();
  function profile(w) {
    const key = identity(w);
    if (!memory.has(key))
      memory.set(key, {
        visits: 0,
        upset: false,
        name: residents[w.resident][0],
        role: residents[w.resident][1],
        hello: residents[w.resident][2],
        tip: residents[w.resident][3],
      });
    return memory.get(key);
  }
  function endTalk() {
    partner = null;
    chatTime = 0;
    $("replies").hidden = true;
  }
  function talk() {
    if (!personNear || fists.arm || personNear.flinch > 0) return;
    const w = personNear,
      f = profile(w);
    partner = w;
    chatTime = w.gesture = 6;
    w.alarmed = f.upset || taken.has(identity(w));
    chat = 1.35;
    const line = w.alarmed
      ? "Jangan dekati saya lagi!"
      : f.visits
        ? "Eh, ketemu lagi! Mau cari apa?"
        : f.hello;
    f.visits++;
    $("replies").hidden = false;
    $("localName").textContent = f.name;
    $("reply1").textContent = w.alarmed ? "1  Minta maaf" : "1  Tanya arah";
    $("reply2").textContent = w.alarmed ? "2  Mundur" : "2  Kabar sekitar";
    message(f.role + "  ·  " + line);
  }
  function answer(n) {
    if (!partner || partner !== personNear) return;
    const w = partner,
      f = profile(w),
      p = w.body.position;
    w.gesture = 2.1;
    chat = 1.15;
    endTalk();
    if (w.alarmed) {
      if (n === 1) {
        f.upset = false;
        w.alarmed = false;
        message(f.name + "  ·  Ya sudah. Jangan diulangi lagi, ya.");
      } else {
        w.gesture = 0.28;
        w.flee = 4;
        message("Kamu mengakhiri percakapan.");
      }
      return;
    }
    const places = world.map.spots.filter(
      (s) => s.name && distance(p.x, p.z, s) > 13,
    );
    places.sort((a, b) => distance(p.x, p.z, a) - distance(p.x, p.z, b));
    const spot = places.length
      ? places[(f.visits - 1) % Math.min(places.length, 6)]
      : null;
    if (n === 1 && spot) {
      w.point = 1.65;
      message(
        f.name +
          "  ·  " +
          spot.name +
          " sekitar " +
          Math.round(distance(p.x, p.z, spot)) +
          " meter. Aku tandai di peta.",
      );
      return spot;
    }
    const news = alert
      ? "Tadi saya lihat polisi nyari kamu."
      : f.visits % 2
        ? f.tip
        : world.map.stalls.length
          ? "Di pasar ada " +
            world.map.stalls[world.walkers.indexOf(w) % world.map.stalls.length]
              .name +
            ". Coba mampir."
          : places[0]
            ? "Biasanya orang sini ketemu di " + places[0].name + "."
            : "Coba cek lowongan antar paket ke Artos.";
    message(f.name + "  ·  " + news);
  }
  function punch() {
    if (active || !fists.begin()) return;
    endTalk();
    hold = chat = 0;
  }
  function impact(p) {
    const w = closest(
      world.walkers.filter((w) => inReach(p, w.body.position, visiblePath)),
      (w) => w.body,
      p.x,
      p.z,
      1.6,
    );
    if (!w) return;
    const f = profile(w);
    f.upset = true;
    w.flinch = 0.48;
    w.alarmed = true;
    w.gesture = 1.45;
    w.flee = world.walkers.indexOf(w) % 2 === 0 ? 5 : 2.8;
    let witnesses = 0;
    for (const other of world.walkers) {
      if (
        other === w ||
        !other.body.visible ||
        distance(p.x, p.z, other.body.position) > 11 ||
        !visiblePath(p.x, p.z, other.body.position)
      )
        continue;
      other.alarmed = true;
      other.gesture = 0.55 + witnesses * 0.23;
      other.flee = 4;
      witnesses++;
    }
    crime(p.x, p.z, 6);
    message(
      f.name +
        (witnesses
          ? "  ·  Tolong!  ·  Saksi memanggil polisi"
          : "  ·  Hei, berhenti!"),
    );
  }
  function update(dt, p, rob, panorama) {
    const { x, z, ride } = p;
    $("punch").hidden = ride || panorama || extent(x, z) < 75;
    if (ride || panorama) fists.reset();
    if (fists.step(dt)) impact(p);
    chatTime -= dt;
    if (partner && (chatTime <= 0 || rob)) endTalk();
    age += dt;
    cooldown = Math.max(0, cooldown - dt);
    vendors.forEach(({ body, pose }, i) => {
      const site = world.map.stalls[i];
      body.visible =
        !!site && distance(x, z, site) < (world.radius < 150 ? 30 : 55);
      if (!body.visible) return;
      const t = age + i * 2.18;
      const { x: u, centerZ: v, dir } = site;
      site.greeting = Math.max(0, (site.greeting || 0) - dt);
      body.position.set(
        u + 0.18 * Math.sin(t * 0.8),
        world.map.height(u, v),
        v,
      );
      const look = Math.atan2(u - x, v - z) - dir;
      body.rotation.y =
        dir +
        (distance(x, z, site) < 4
          ? 0.43 * Math.atan2(Math.sin(look), Math.cos(look))
          : 0.19 * Math.sin(t * 0.95));
      pose(
        t * 3,
        0.05,
        false,
        0,
        1,
        site.greeting ? "wave" : "reach",
        site.greeting
          ? Math.min(1, site.greeting * 4)
          : 0.31 + 0.185 * Math.sin(t * 1.7),
        t,
      );
    });
    chat = Math.max(0, chat - dt);
    if (active) {
      active.o.position.set(x, p.y, z);
      active.o.rotation.set(
        0,
        p.yaw,
        active.kind === "bike" ? p.lean : 0,
        "YXZ",
      );
    }
    const onFoot = !panorama && !ride && extent(x, z) > 75;
    stall = onFoot
      ? world.map.stalls
          .filter(
            (v) =>
              (!world.errand || world.errand.items.has(v.name)) &&
              distance(x, z, v) < 2.75 &&
              Math.abs(z - 34) < 2.38,
          )
          .sort((a, b) => distance(x, z, a) - distance(x, z, b))[0]
      : null;
    $("buy").hidden = !stall;
    if (stall) {
      const label = world.errand
        ? "B  Ambil " + stall.name
        : "B  " +
          (cash >= stall.price ? "Beli " : "Menu ") +
          stall.name +
          " · " +
          rupiah(stall.price);
      if ($("buy").textContent !== label) $("buy").textContent = label;
    }
    const next = onFoot
      ? closest(world.walkers, (a) => a.body, x, z, 2.65)
      : null;
    if (next !== personNear) hold = 0;
    personNear = next;
    if (partner && personNear !== partner) endTalk();
    near = onFoot ? closest(all(), (v) => v.o, x, z, 3.2) : null;
    const available = personNear && !taken.has(identity(personNear));
    if (available && rob && !fists.arm) {
      personNear.gesture = 0.42;
      personNear.alarmed = true;
      hold += dt;
      if (hold >= 1.2) {
        const loot = 25000 + world.walkers.indexOf(personNear) * 12000;
        cash += loot;
        progress.balance(cash);
        crime(x, z, 12);
        taken.add(identity(personNear));
        hold = 0;
        personNear.gesture = 2.1;
        personNear.flee = 5;
        message("+" + rupiah(loot) + " · Tolong! Panggil polisi!");
      }
    } else hold = 0;
    $("speak").hidden = !personNear;
    $("rob").hidden = !available;
    $("seize").hidden = !near;
    if (near) {
      const action = "G  " + (near.owned ? "Naik " : "Ambil ") + label(near);
      if ($("seize").textContent !== action) $("seize").textContent = action;
    }
    $("rob").style.setProperty("--held", Math.round((hold / 1.2) * 100) + "%");
    if (alert > 0) {
      alert = Math.max(0, alert - dt);
      level = Math.min(level, Math.ceil(alert / 9));
      $("stars").hidden = false;
      $("stars").textContent = "★".repeat(level) + "☆".repeat(5 - level);
      $("stars").ariaLabel = "Dicari " + level + " dari 5";
      const pos = officer.body.position;
      const last = trail.at(-1);
      if (!last || distance(x, z, last) > 0.48) trail.push({ x, z });
      delay = Math.max(0, delay - dt);
      if (!delay) {
        officer.body.visible = true;
        let remaining = dt * (3.25 + level * 0.64);
        while (remaining > 0 && trail.length) {
          const goal = trail[0],
            d = distance(pos.x, pos.z, goal);
          if (d < 0.01) {
            trail.shift();
            continue;
          }
          const stride = Math.min(d, remaining);
          officer.body.rotation.y = Math.atan2(pos.x - goal.x, pos.z - goal.z);
          pos.x += ((goal.x - pos.x) * stride) / d;
          pos.z += ((goal.z - pos.z) * stride) / d;
          remaining -= stride;
        }
        pos.y = world.map.height(pos.x, pos.z) + deck(pos.x, pos.z);
        officer.pose(age * 11, 1);
        if (distance(x, z, pos) < 1.5 && visiblePath(x, z, pos)) {
          cash = 0;
          progress.balance(cash);
          $("wallet").hidden = true;
          clear();
          return true;
        }
      }
      if (!alert) {
        clear();
        message("Pengejaran berakhir");
      }
    }
    const report = alert
      ? "  •  DICARI " +
        Math.ceil(alert) +
        " dtk" +
        (officer.body.visible
          ? "  ·  " + Math.round(distance(x, z, officer.body.position)) + " m"
          : "")
      : "";
    const text = rupiah(cash) + report;
    $("wallet").hidden = panorama || (!cash && !alert);
    if ($("wallet").textContent !== text) $("wallet").textContent = text;
    $("wallet").classList.toggle("wanted", alert > 0);
  }
  return {
    reward(job) {
      const amount = job.pay;
      progress.reward(job);
      cash = progress.cash;
      message("Selesai  +" + rupiah(amount));
    },
    report(x, z) {
      if (cooldown <= 0) {
        crime(x, z, 5);
        cooldown = 4;
      }
    },
    testDrive(model) {
      const v = fleet.find((v) => v.model === model);
      if (!v?.o.visible) return;
      active = v;
      const road = nearest(
        v.o.position.x,
        v.o.position.z,
        world.map.lines,
        (l) => l[5] > 5,
      );
      if (road) {
        const dir = v.o.rotation.y;
        const free = (a, b, r) => world.blocked(a, b, r) || parked(a, b, r, v);
        if (!occupied(road.x, road.z, dir, "van", free))
          v.o.position.set(road.x, world.map.height(road.x, road.z), road.z);
      }
      v.owned = true;
      const { x, z } = v.o.position;
      return { x, z, yaw: v.o.rotation.y };
    },
    punch,
    answer,
    setup,
    update,
    talk,
    order,
    enter,
    exit,
    parked,
    busy,
    get nearby() {
      return Boolean(personNear);
    },
    shadows: [
      ...fleet,
      ...world.vehicles,
      ...world.walkers.map((w) => ({ o: w.body })),
      ...vendors.map((w) => ({ o: w.body })),
      { o: officer.body },
    ],
    get kind() {
      return active?.kind;
    },
    get wanted() {
      return alert > 0;
    },
    get gesture() {
      return fists.arm
        ? fists.arm > 0
          ? "jabR"
          : "jabL"
        : hold
          ? "reach"
          : chat
            ? "wave"
            : "";
    },
    get weight() {
      return fists.arm
        ? fists.weight
        : hold
          ? Math.min(1, hold * 4)
          : Math.min(1, chat * 3);
    },
  };
}
