import { viewpoints, corridor, photoStops, photoStop } from "./downtown.js";
import { route, advance, drawPath } from "./gps.js";
import { districtMap } from "./district-map.js";
import { BX, BZ, extent } from "./borobudur.js";
import { openMap, nearest } from "./geography.js";
const $ = (id) => document.getElementById(id);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function navigatorUI(world, jump, notify, progress) {
  let db, target, atlas;
  const chooser = $("picker"),
    list = $("results"),
    info = $("info"),
    q = $("search");
  const radar = $("radar"),
    c = radar.getContext("2d");
  c.scale(radar.width / 256, radar.height / 256);
  const label = (spot) => spot.name || spot.jenis;
  let path = [],
    stamp = 0,
    calculating = false,
    retry = 0,
    hint = "";
  function status(text) {
    hint = text;
    $("mapHint").textContent = text;
    $("fit").hidden = path.length < 2;
    atlas.request();
  }
  async function guide(p, fit = false, start = current) {
    const id = ++stamp;
    target = p;
    path = [];
    calculating = false;
    if (!p) return status("Ketuk untuk pasang pin");
    calculating = true;
    status("Menghitung rute…");
    try {
      const result = await route(start, p);
      if (id !== stamp) return;
      path = result;
      last = -Infinity;
      const d = path[0]?.remaining || 0;
      status(
        d > 0
          ? "Rute jalan · " +
              (d > 1000 ? (d / 1000).toFixed(1) + " km" : Math.ceil(d) + " m")
          : path.length
            ? "Dekat tujuan"
            : "Rute jalan tidak tersedia",
      );
      if (fit && path.length > 1 && chooser.open) atlas.fit();
    } catch (e) {
      if (id === stamp) status("Jaringan jalan gagal dimuat");
    } finally {
      if (id === stamp) calculating = false;
    }
  }
  function choose(p) {
    guide(p, true);
    atlas.focus(p, p.grup === "kecamatan" ? 0.34 : 0.94);
    chooser.classList.add("picked");
    info.replaceChildren();
    const title = document.createElement("h3");
    title.textContent = label(p);
    info.append(title);
    const text = document.createElement("div");
    text.textContent = [
      p.grup,
      p.jenis,
      p.brand,
      p["addr:full"] || p["addr:street"] || p.jalan_terdekat,
      p.opening_hours,
      p.cuisine,
      p.inscription,
      p.surface,
      p.lanes && p.lanes + " lajur",
      p.width && "Lebar " + p.width + " m",
      p.maxspeed && p.maxspeed + " km/jam",
      ["1", "yes", "-1"].includes(p.oneway) && "Satu arah",
    ]
      .filter(Boolean)
      .join(" · ");
    info.append(text);
    if (p.jenis === "ikon") {
      const prompt = document.createElement("p");
      prompt.textContent = progress.stamped(p.name)
        ? "Cap foto sudah terkumpul."
        : "Tekan P atau ikon kamera di dekat titik ini untuk mendapat cap foto.";
      info.append(prompt);
    }
    if (p.contoh) {
      const img = document.createElement("img");
      img.src = globalThis.lintasSigns?.[p.contoh] || "./data/" + p.contoh;
      img.alt = "Desain contoh " + label(p);
      info.append(img);
      info.append(document.createTextNode("Contoh papan nama"));
    }
    function button(title, fn) {
      const b = document.createElement("button");
      b.textContent = title;
      b.onclick = fn;
      info.append(b);
    }
    button(
      p.id === "relation/22176009"
        ? "Kunjungi candi"
        : p.jenis === "ikon"
          ? "Kunjungi lokasi"
          : "Pindah ke jalan terdekat",
      () => {
        chooser.close();
        jump(p.x, p.z, p.hub ? p.name : undefined, p.osm);
      },
    );
    button("Tandai tujuan", () => chooser.close());
    if (p.url) {
      const a = document.createElement("a");
      a.href = p.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "Lihat di OpenStreetMap ↗";
      info.append(a);
    }
    info.scrollTop = 0;
  }
  let current = { x: 0, z: 0 };
  function results() {
    chooser.classList.remove("picked");
    const term = q.value.trim().toLowerCase();
    list.replaceChildren();
    const kind = $("filter").value;
    for (const b of document.querySelectorAll("#quick button"))
      b.setAttribute("aria-pressed", String(kind === b.dataset.grup));
    const spots = db.places.filter(
      (p) =>
        (!kind ||
          p.grup === kind ||
          p.jenis === kind ||
          (kind === "marketplace" && p.hub && p.name.startsWith("Pasar ")) ||
          (kind === "mall" && p.hub && /City Hall|Mall/.test(p.name))) &&
        (!term || p.query.includes(term)),
    );
    spots.sort(
      (a, b) =>
        (term
          ? Number(b.name?.toLowerCase() === term) -
            Number(a.name?.toLowerCase() === term)
          : 0) ||
        (term
          ? Number(b.id === "relation/22176009") -
            Number(a.id === "relation/22176009")
          : 0) ||
        dist(a, current) - dist(b, current),
    );
    atlas.filter(term || kind ? spots.slice(0, 300) : []);
    $("count").textContent =
      spots.length.toLocaleString("id-ID") +
      " hasil · " +
      (kind === "ikon"
        ? "Paspor Foto " + progress.stamps + "/" + photoStops.length
        : "urut terdekat");
    let start = 0;
    function more() {
      for (const p of spots.slice(start, start + 40)) {
        const b = document.createElement("button");
        const distance = dist(p, current);
        const caption =
          p.jenis === "ikon"
            ? progress.stamped(p.name)
              ? "✓ Dicap"
              : "Belum dicap"
            : p.patokan;
        b.textContent =
          label(p) +
          " · " +
          caption +
          " · " +
          (distance < 1000
            ? Math.round(distance) + " m"
            : (distance / 1000).toLocaleString("id-ID", {
                maximumFractionDigits: 1,
              }) + " km");
        b.classList.toggle(
          "stamped",
          p.jenis === "ikon" && progress.stamped(p.name),
        );
        b.onclick = () => choose(p);
        list.append(b);
      }
      start += 40;
      if (start < spots.length) {
        const b = document.createElement("button");
        b.textContent = "Lainnya…";
        b.onclick = () => {
          b.remove();
          more();
        };
        list.append(b);
      }
    }
    more();
    list.scrollTop = 0;
  }
  $("nearby").onclick = () => {
    if (!world.map) return;
    const { x, z } = current;
    const buildings = world.map.buildings
      .map(([height, kind, name, ring, tags, id]) => {
        const [u, v] = ring.reduce((best, p) =>
          Math.hypot(p[0] - x, p[1] - z) < Math.hypot(best[0] - x, best[1] - z)
            ? p
            : best,
        );
        const number = tags["addr:housenumber"];
        const street = tags["addr:street"];
        const title =
          name ||
          [street, number].filter(Boolean).join(" ") ||
          (kind === "yes" ? "Bangunan" : kind === "house" ? "Rumah" : kind);
        return {
          x: u,
          z: v,
          name: title,
          id: "way/" + id,
          grup: "Bangunan",
          url: "https://www.openstreetmap.org/way/" + id,
          jenis:
            [
              tags["building:levels"] && tags["building:levels"] + " lantai",
              tags["building:material"],
              tags["roof:shape"] && "Atap " + tags["roof:shape"],
              tags["roof:material"],
              tags["roof:height"] &&
                "Tinggi atap " + tags["roof:height"] + " m",
              tags["building:colour"],
            ]
              .filter(Boolean)
              .join(" · ") || "Bentuk fasad diperkirakan",
        };
      })
      .sort((a, b) => dist(a, current) - dist(b, current))
      .slice(0, 32);
    list.replaceChildren();
    $("count").textContent = "Bangunan sekitar pemain · sumber OpenStreetMap";
    for (const spot of buildings) {
      const b = document.createElement("button");
      b.textContent =
        spot.name + " · " + Math.round(dist(spot, current)) + " m";
      b.onclick = () => choose(spot);
      list.append(b);
    }
    info.textContent = buildings.length
      ? "Pilih bangunan untuk melihat atribut yang tercatat."
      : "Belum ada bangunan terpetakan di dekat sini.";
  };
  $("locate").onclick = () => {
    if (!db) return;
    chooser.showModal();
    atlas.open();
    results();
    $("mapHint").textContent = target ? hint : "Ketuk untuk pasang pin";
    $("done").focus();
  };
  radar.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) $("locate").click();
  };
  radar.onclick = () => $("locate").click();
  for (const b of document.querySelectorAll("#quick button"))
    b.onclick = () => {
      q.value = "";
      $("filter").value = b.dataset.grup;
      results();
      if (b.dataset.grup === "kecamatan") $("region").click();
    };
  $("done").onclick = () => chooser.close();
  $("clear").onclick = () => {
    guide(null);
    info.replaceChildren();
    chooser.close();
  };
  q.oninput = $("filter").onchange = results;
  let last = -Infinity;
  function update(x, z, yaw, time) {
    current = { x, z };
    if (!db || (time - last < 140 && !$("goal").textContent.includes("Memuat")))
      return;
    last = time;
    const stop = photoStop(x, z);
    $("camera").classList.toggle(
      "collect",
      Boolean(stop && !progress.stamped(stop.name)),
    );
    const { map } = world;
    const name = nearest(x, z, map.lines, (l) => !!l[6])?.line[6];
    const nearestPlace = db.hubs.reduce((a, b) =>
      dist(a, current) < dist(b, current) ? a : b,
    );
    const site = extent(x, z) < 96;
    $("place").textContent = site
      ? "Candi Borobudur"
      : name || nearestPlace.name;
    const local = db.hubs.find((p) =>
      p.yaw !== undefined
        ? dist(current, p) < 18
        : p.name === "Pasar Alun-Alun"
          ? x >= -26 && x < 8 && Math.abs(z - 34) < 8
          : p.name === "Artos Mall"
            ? x >= 663 && x < 890 && z > 2910 && z < 3020
            : p.name === "Plaza Muntilan"
              ? dist(current, p) < 50
              : false,
    );
    const spot =
      (site && !target
        ? {
            x: BX,
            z: BZ,
            name: extent(x, z) < 30 ? "Stupa utama" : "Teras candi",
          }
        : null) ||
      target ||
      local ||
      map.spots
        .filter((p) => p.name)
        .sort((a, b) => dist(a, current) - dist(b, current))[0] ||
      nearestPlace;
    const direct = dist(spot, current);
    if (
      target &&
      direct > 30 &&
      !calculating &&
      path.length &&
      advance(path, current) > 33 &&
      time > retry
    ) {
      retry = time + 3500;
      guide(target);
    }
    const next = path.find((p) => p.remaining < path[0].remaining - 18);
    const aim = next || spot;
    const delta = Math.atan2(aim.x - x, z - aim.z) + yaw;
    const d = next
      ? path[0].remaining + dist(current, path[0]) + dist(spot, path.at(-1))
      : direct;
    $("goal").textContent = label(spot);
    $("step").textContent = target ? "◆" : "◎";
    $("dist").style.setProperty("--bearing", delta + "rad");
    $("dist").classList.toggle("arrived", d < 8);
    $("dist").textContent =
      d > 1000 ? (d / 1000).toFixed(1) + " km" : Math.round(d) + " m";
    radar.parentElement.style.setProperty("--yaw", yaw + "rad");
    c.fillStyle = "#557264";
    c.fillRect(0, 0, 256, 256);
    c.save();
    c.translate(128, 128);
    c.rotate(yaw);
    c.scale(1.2, 1.2);
    c.translate(-x, -z);
    c.fillStyle = "#314949";
    for (const [, , , points] of map.buildings) {
      if (Math.abs(points[0][0] - x) > 126 || Math.abs(points[0][1] - z) > 126)
        continue;
      c.beginPath();
      for (const [u, v] of points) c.lineTo(u, v);
      c.fill();
    }
    for (const l of map.lines) {
      if (l[4] !== "road" && l[4] !== "water") continue;
      c.lineWidth = l[5] + 1;
      c.lineCap = "round";
      c.strokeStyle =
        l[4] === "water" ? "#397296" : l[5] >= 6 ? "#e6daba" : "#acba9e";
      c.beginPath();
      c.moveTo(l[0], l[1]);
      c.lineTo(l[2], l[3]);
      c.stroke();
    }
    if (site) {
      c.fillStyle = "#928271";
      c.fillRect(BX - 59, BZ - 59, 118, 118);
      c.strokeStyle = "#e5d8b2";
      c.lineWidth = 2;
      for (let r = 59; r >= 34; r -= 5)
        c.strokeRect(BX - r, BZ - r, 2 * r, 2 * r);
      for (let r = 29; r > 0; r -= 6) {
        c.beginPath();
        c.arc(BX, BZ, r, 0, 7);
        c.stroke();
      }
    }
    for (const p of map.spots) {
      c.fillStyle = p.grup === "shop" ? "#ffb956" : "#9de4d7";
      c.beginPath();
      c.arc(p.x, p.z, 2.7, 0, 7);
      c.fill();
    }
    for (const stall of map.stalls) {
      c.fillStyle = "#ffb956";
      c.fillRect(stall.x - 1.9, stall.centerZ - 1.25, 3.8, 2.5);
    }
    drawPath(c, path.slice(0, 100));
    if (world.officer?.visible) {
      const p = world.officer.position;
      c.fillStyle = "#ff4248";
      c.beginPath();
      c.arc(p.x, p.z, 7, 0, 7);
      c.fill();
    }
    c.restore();
    c.save();
    c.translate(128, 128);
    c.rotate(Math.atan2(spot.x - x, z - spot.z) + yaw);
    c.fillStyle = "#ffbd4a";
    c.beginPath();
    c.arc(0, -Math.min(direct * 1.2, 111), 8, 0, 7);
    c.fill();
    c.restore();
    c.fillStyle = "#78efff";
    c.strokeStyle = "#0b3041";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(128, 110);
    c.lineTo(140, 143);
    c.lineTo(128, 137);
    c.lineTo(116, 143);
    c.closePath();
    c.fill();
    c.stroke();
  }
  async function init() {
    db = await openMap();
    db.hubs = Object.entries(db.manifest.places).map(([name, [x, z]]) => ({
      name,
      x,
      z,
    }));
    db.hubs.splice(
      2,
      0,
      { name: "Sawah Magelang", x: -7988.35, z: 11990.35, osm: 699641837 },
      { name: "Sawah Sleman", x: 11677.9, z: 25764.65, osm: 366974350 },
    );
    db.hubs.splice(6, 0, { name: "Masjid Agung Kauman", x: -73, z: 12 });
    db.hubs.splice(2, 0, ...viewpoints.map((h) => ({ ...h })));
    for (const v of corridor) {
      const existing = db.hubs.find((h) => h.name === v.name);
      if (existing) Object.assign(existing, v);
      else db.hubs.push({ ...v });
    }
    db.places = db.places.slice();
    for (const h of db.hubs) {
      h.hub = true;
      h.grup = db.manifest.districts.includes(h.name) ? "kecamatan" : "tujuan";
      h.jenis =
        h.yaw !== undefined
          ? "ikon"
          : h.name === "Pasar Alun-Alun"
            ? "marketplace"
            : /Mall|Plaza/.test(h.name)
              ? "mall"
              : h.grup;
      h.patokan = h.grup === "kecamatan" ? "Kab. Magelang" : "Jelajah";
      db.places.push(h);
    }
    for (const r of db.roads) {
      const hub = db.hubs.reduce((a, b) => (dist(a, r) < dist(b, r) ? a : b));
      db.places.push({
        ...r,
        id: "way/" + r.osm,
        url: "https://www.openstreetmap.org/way/" + r.osm,
        jenis: r.road,
        grup: "jalan",
        patokan: hub.name,
      });
    }
    for (const p of db.places)
      p.query = [
        p.id === "relation/22176009" ? "Candi Borobudur" : p.name,
        p.brand,
        (p.jenis === "ikon" && p.inscription) || "",
        p.jenis === "mall"
          ? "mall mal pusat belanja"
          : p.jenis === "marketplace"
            ? "pasar"
            : p.jenis,
        p.patokan,
        p.jalan_terdekat,
        p["addr:street"],
      ]
        .join(" ")
        .toLowerCase();
    for (const k of new Set(db.places.map((p) => p.grup)))
      $("filter").add(new Option(k, k));
    $("filter").add(new Option("Ikon kota", "ikon"));
    $("filter").add(new Option("Mal", "mall"));
    $("filter").add(new Option("Pasar", "marketplace"));
    db.hubs.push({
      hub: true,
      name: "Pajeksan",
      x: 16246.05,
      z: 35315.35,
      osm: 93814130,
    });
    atlas = districtMap(
      db,
      choose,
      () => current,
      () => target,
      () => path,
    );
    for (const h of db.hubs) {
      const b = document.createElement("button");
      b.textContent = h.name;
      b.onclick = () => {
        guide(null);
        chooser.close();
        jump(h.x, h.z, h.name, h.osm);
      };
      $("hubs").append(b);
    }
    return db;
  }
  return {
    init,
    update,
    guide,
    get path() {
      return path;
    },
  };
}
