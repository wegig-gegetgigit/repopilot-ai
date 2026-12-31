import rice from "./rice.json";
import { drawPath } from "./gps.js";
import { readData } from "./geography.js";
const $ = (id) => document.getElementById(id);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const format = (m) =>
  m >= 1000 ? (m / 1000).toLocaleString("id-ID") + " km" : m + " m";
export function districtMap(db, choose, getPlayer, getTarget, getPath) {
  const board = $("district"),
    ctx = board.getContext("2d"),
    image = new Image();
  const { tiles, border = [] } = db.manifest;
  const bounds = (key, offset, fn) => fn(...tiles.map((t) => t[key])) + offset;
  const left = bounds("x", -1000, Math.min),
    top = bounds("z", -1000, Math.min),
    right = bounds("x", 1000, Math.max),
    bottom = bounds("z", 1000, Math.max);
  const detail = new Map(),
    pending = new Set(),
    points = new Map(),
    hits = [];
  let x = 0,
    z = 0,
    scale = 0.1,
    w,
    h,
    drag = false,
    queued = false,
    active = [];
  const fromScreen = (u, v) => ({
    x: x + (u - w / 2) / scale,
    z: z + (v - h / 2) / scale,
  });
  const X = (a) => w / 2 + (a - x) * scale,
    Y = (b) => h / 2 + (b - z) * scale;
  function request() {
    if (queued || !$("picker").open) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if ($("picker").open) paint();
    });
  }
  function focus(p, k = 0.38) {
    x = p.x;
    z = p.z;
    scale = k;
    request();
  }
  function zoom(k, u = w / 2, v = h / 2) {
    const a = fromScreen(u, v);
    scale = clamp(scale * k, 0.003, 5);
    x = a.x - (u - w / 2) / scale;
    z = a.z - (v - h / 2) / scale;
    request();
  }
  function tile(t) {
    const key = t.file.slice(0, -4);
    if (detail.has(key)) return detail.get(key);
    if (!pending.has(key) && pending.size < 3) {
      pending.add(key);
      readData(key)
        .then((data) => {
          if (detail.size >= 9) detail.delete(detail.keys().next().value);
          detail.set(key, data);
        })
        .catch(() => detail.set(key, null))
        .finally(() => {
          pending.delete(key);
          request();
        });
    }
  }
  function paint() {
    w = board.clientWidth;
    h = board.clientHeight;
    if (!w || !h) return;
    let px = Math.min(devicePixelRatio, 2);
    board.width = w * px;
    board.height = h * px;
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.fillStyle = "#102128";
    ctx.fillRect(0, 0, w, h);
    x = clamp(x, left, right);
    z = clamp(z, top, bottom);
    if (image.naturalWidth)
      ctx.drawImage(
        image,
        X(left),
        Y(top),
        (right - left) * scale,
        (bottom - top) * scale,
      );
    const nearby = tiles.filter(
      (t) =>
        Math.abs(t.x - x) < w / scale / 2 + 1000 &&
        Math.abs(t.z - z) < h / scale / 2 + 1000,
    );
    const names = [];
    ctx.lineJoin = ctx.lineCap = "round";
    if (scale >= 0.19 && nearby.length <= 9) {
      for (const t of nearby) {
        const data = tile(t);
        if (!data) continue;
        ctx.fillStyle = "#203c38";
        ctx.fillRect(
          X(t.x - 1000),
          Y(t.z - 1000),
          2000 * scale + 0.5,
          2000 * scale + 0.5,
        );
      }
      for (const t of nearby) {
        const data = detail.get(t.file.slice(0, -4));
        if (!data) continue;
        for (const [id, kind, ring] of data.areas) {
          const col = rice[id]
            ? "#849f48"
            : {
                water: "#1c5968",
                forest: "#154731",
                wood: "#154731",
                orchard: "#356639",
                park: "#316448",
                grass: "#305846",
                farmland: "#465a38",
                parking: "#364545",
              }[kind];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.beginPath();
          for (const [a, b] of ring) ctx.lineTo(X(a), Y(b));
          ctx.fill();
        }
        ctx.fillStyle = "#647573";
        ctx.beginPath();
        for (const [, , , ring] of data.buildings) {
          const [a, b] = ring[0];
          if (
            Math.abs(a - x) > w / scale / 2 + 160 ||
            Math.abs(b - z) > h / scale / 2 + 160
          )
            continue;
          ctx.moveTo(X(a), Y(b));
          for (const [a, b] of ring) ctx.lineTo(X(a), Y(b));
          ctx.closePath();
        }
        ctx.fill("evenodd");
      }
      for (const t of nearby) {
        const data = detail.get(t.file.slice(0, -4));
        if (!data) continue;
        for (const [a, b, u, v, type, size, label] of data.lines) {
          if (type !== "road" && type !== "water" && type !== "rail") continue;
          if (
            Math.min(X(a), X(u)) > w + 20 ||
            Math.max(X(a), X(u)) < -20 ||
            Math.min(Y(b), Y(v)) > h + 20 ||
            Math.max(Y(b), Y(v)) < -20
          )
            continue;
          ctx.lineWidth = Math.max(1.1, size * scale);
          ctx.strokeStyle =
            type === "water"
              ? "#3889a2"
              : type === "rail"
                ? "#161d21"
                : size >= 7
                  ? "#e9bb74"
                  : size >= 4
                    ? "#bdc5ad"
                    : "#91a5a0";
          ctx.beginPath();
          ctx.moveTo(X(a), Y(b));
          ctx.lineTo(X(u), Y(v));
          ctx.stroke();
          if (type === "road" && label)
            names.push({
              name: label,
              x: (a + u) / 2,
              z: (b + v) / 2,
              len: Math.hypot(a - u, b - v),
            });
        }
      }
    }
    if (scale < 0.19) {
      ctx.strokeStyle = "#a3d4b4aa";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      for (const ring of border) {
        ctx.beginPath();
        for (const [a, b] of ring) ctx.lineTo(X(a), Y(b));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    const player = getPlayer(),
      target = getTarget();
    if (target) drawPath(ctx, getPath(), X, Y);
    const boxes = [],
      shown = new Set();
    hits.length = 0;
    function label(p, color, important = false, street = false) {
      const u = X(p.x),
        v = Y(p.z),
        text = p.name || p.jenis;
      if (
        !text ||
        u < 0 ||
        u > w ||
        v < 0 ||
        v > h ||
        (!important && (v < 68 || v > h - 38 || (u > w - 46 && v < 166))) ||
        shown.has(text)
      )
        return;
      ctx.font = (important ? "700 14" : "600 12") + "px system-ui";
      const l = Math.min(w - 15, ctx.measureText(text).width + 15);
      const a = clamp(u - l / 2, 3, w - l - 3),
        b = v > 36 ? v - 33 : v + 10;
      if (
        !important &&
        boxes.some(
          ([i, j, k]) =>
            i < a + l + 12 && i + k + 5 > a && Math.abs(j - b) < 40,
        )
      )
        return;
      shown.add(text);
      boxes.push([a, b, l]);
      if (!street) {
        ctx.fillStyle = "#0b1c21ef";
        ctx.beginPath();
        ctx.roundRect(a, b, l, 22, 5);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(u, v, important ? 6 : 4, 0, 7);
        ctx.fill();
        hits.push({ p, a, b, l, u, v });
      } else {
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#122426";
        ctx.strokeText(text, a + 7, b + 15, l - 13);
      }
      ctx.fillStyle = color;
      ctx.fillText(text, a + 7, b + 15, l - 13);
    }
    if (target) label(target, "#ffd06e", true);
    const pins = active.length ? active : db.hubs;
    for (const p of pins)
      label(
        p,
        p.jenis === "mall" || /Mall|Plaza|Pasar/.test(p.name)
          ? "#ffce74"
          : "#f0f4ef",
      );
    if (scale > (target?.name?.length ? 0.4 : 0.085) && !active.length)
      for (const p of db.places)
        if (p.name && p.grup !== "jalan")
          label(p, p.grup === "shop" ? "#ffd183" : "#9de6d3");
    names.sort((a, b) => b.len - a.len);
    for (const p of names) label(p, "#f0f4ef", false, true);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#eefdfa";
    ctx.fillStyle = "#02b89d";
    ctx.beginPath();
    ctx.arc(X(player.x), Y(player.z), 7, 0, 7);
    ctx.fill();
    ctx.stroke();
    const meters =
      [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].find(
        (n) => n * scale >= 40,
      ) || 20000;
    $("measure").style.width = meters * scale + "px";
    $("measure").textContent = format(meters);
  }
  function select(u, v) {
    const hit = hits.find(
      (t) =>
        (u >= t.a && u <= t.a + t.l && v >= t.b && v <= t.b + 22) ||
        Math.hypot(u - t.u, v - t.v) < 12,
    );
    if (hit) return choose(hit.p);
    const p = fromScreen(u, v);
    if (
      !tiles.some(
        (t) =>
          Math.round(p.x / 2000) * 2000 === t.x &&
          Math.round(p.z / 2000) * 2000 === t.z,
      )
    ) {
      $("mapHint").textContent = "Di luar cakupan peta";
      return;
    }
    choose({ ...p, name: "Pin pilihan", jenis: "Titik peta" });
  }
  board.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY, -180, 180) * 0.005), e.offsetX, e.offsetY);
  };
  const gap = () => {
    const [a, b] = points.values();
    return b ? Math.hypot(a.u - b.u, a.v - b.v) : 0;
  };
  board.onpointerdown = (e) => {
    if (!points.size) drag = false;
    else drag = true;
    board.setPointerCapture(e.pointerId);
    points.set(e.pointerId, {
      u: e.offsetX,
      v: e.offsetY,
      startX: e.offsetX,
      startY: e.offsetY,
    });
  };
  board.onpointermove = (e) => {
    const p = points.get(e.pointerId);
    if (!p) return;
    const u = e.offsetX,
      v = e.offsetY,
      k = gap();
    if (Math.hypot(u - p.startX, v - p.startY) > 4) drag = true;
    if (!drag) return;
    if (!k) {
      x -= (u - p.u) / scale;
      z -= (v - p.v) / scale;
    }
    p.u = u;
    p.v = v;
    if (k > 3) zoom(gap() / k);
    request();
  };
  board.onpointerup = (e) => {
    if (points.has(e.pointerId) && !drag) select(e.offsetX, e.offsetY);
    points.delete(e.pointerId);
  };
  board.onlostpointercapture = board.onpointercancel = (e) =>
    points.delete(e.pointerId);
  $("zoomIn").onclick = () => zoom(1.8);
  $("zoomOut").onclick = () => zoom(1 / 1.8);
  function fit() {
    const points = [...getPath(), getPlayer(), getTarget()].filter(Boolean);
    const xs = points.map((p) => p.x),
      zs = points.map((p) => p.z);
    const a = Math.min(...xs),
      b = Math.max(...xs),
      c = Math.min(...zs),
      d = Math.max(...zs);
    focus(
      { x: (a + b) / 2, z: (c + d) / 2 },
      Math.min(
        2,
        Math.max(50, board.clientWidth - 110) / Math.max(1, b - a),
        Math.max(50, board.clientHeight - 142) / Math.max(1, d - c),
      ),
    );
  }
  $("fit").onclick = fit;
  $("myPos").onclick = () => focus(getPlayer(), 1.35);
  $("region").onclick = () =>
    focus(
      { x: (left + right) / 2, z: (top + bottom) / 2 },
      Math.min(
        (board.clientWidth - 28) / (right - left),
        (board.clientHeight - 22) / (bottom - top),
      ),
    );
  new ResizeObserver(request).observe(board);
  image.onload = request;
  image.src = globalThis.lintasArt?.region || "./art/region.webp";
  return {
    fit,
    focus,
    request,
    filter(pins) {
      active = pins;
      request();
    },
    open() {
      focus(getPlayer(), 0.82);
    },
  };
}
