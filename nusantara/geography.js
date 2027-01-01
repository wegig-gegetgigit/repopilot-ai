// The street tiles share the Atlas coordinate frame: metres east and south.
const key = (x, z) => Math.round(x / 2000) + "_" + Math.round(z / 2000);
const cache = new Map();
function decode(encoded) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded);
  const chars = atob(encoded),
    bytes = new Uint8Array(chars.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = chars.charCodeAt(i);
  return bytes;
}
export async function readData(id, binary = false) {
  const res = globalThis.lintasTiles
    ? new Response(decode(globalThis.lintasTiles[id]))
    : await fetch("./streets/" + id + ".bin");
  if (!res.ok) throw new Error("Gagal memuat " + id);
  const plain = new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  );
  return binary ? plain.arrayBuffer() : plain.json();
}
export function nearest(x, z, lines, filter = () => true) {
  let best = Infinity,
    result;
  for (const line of lines) {
    if (line[4] !== "road" || !filter(line)) continue;
    const [a, b, u, v] = line,
      dx = u - a,
      dz = v - b;
    const t = Math.min(
      1,
      Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
    );
    const px = a + t * dx,
      pz = b + t * dz,
      d = Math.hypot(px - x, pz - z);
    if (d < best) {
      best = d;
      result = { x: px, z: pz, d, line, angle: Math.atan2(-dx, -dz) };
    }
  }
  return result;
}
export function contains(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [u, v] = ring[j];
    if (b > z !== v > z && x < ((u - a) * (z - b)) / (v - b) + a)
      inside = !inside;
  }
  return inside;
}
export async function openMap() {
  const [manifest, places, roads, sections, heights] = await Promise.all([
    globalThis.lintasManifest ||
      fetch("./map/index.json").then((r) => r.json()),
    readData("places"),
    readData("roads"),
    readData("sections"),
    readData("relief", true),
  ]);
  const relief = new Int16Array(heights);
  const ids = new Set(manifest.tiles.map((t) => key(t.x, t.z)));
  for (const p of places) {
    p.x = Number(p.x);
    p.z = Number(p.z);
  }
  async function load(x, z) {
    const targets = new Set();
    for (const u of [-420, 0, 420])
      for (const v of [-420, 0, 420]) {
        const id = key(x + u, z + v);
        if (ids.has(id)) targets.add(id);
      }
    const tiles = new Map();
    await Promise.all(
      [...targets].map(async (id) => {
        if (!cache.has(id))
          cache.set(
            id,
            readData(id)
              .then((tile) => {
                applySections(tile, sections[id]);
                return tile;
              })
              .catch((err) => {
                cache.delete(id);
                throw err;
              }),
          );
        tiles.set(id, await cache.get(id));
      }),
    );
    for (const id of cache.keys())
      if (!targets.has(id) && cache.size > 6) cache.delete(id);
    function height(a, b) {
      const h = tiles.get(key(a, b))?.y;
      if (!h) {
        // Never let the outside of a boundary tile fall to sea level.
        const i = Math.round(x / 2000) * 2000,
          j = Math.round(z / 2000) * 2000;
        const clamp = (v) => Math.max(-999.99, Math.min(999.99, v));
        if (!tiles.has(key(x, z))) return 0;
        return height(i + clamp(a - i), j + clamp(b - j));
      }
      const u = (a - Math.round(a / 2000) * 2000 + 1000) / 25,
        v = (b - Math.round(b / 2000) * 2000 + 1000) / 25;
      const i = Math.floor(u),
        j = Math.floor(v),
        k = i + 81 * j,
        f = u - i,
        g = v - j;
      return (
        ((1 - f) * (h[k] * (1 - g) + h[k + 81] * g) +
          f * (h[k + 1] * (1 - g) + h[k + 82] * g)) /
        100
      );
    }
    const lines = [],
      buildings = [],
      objects = [],
      areas = new Map();
    const near = (a, b, r) => Math.abs(a - x) < r && Math.abs(b - z) < r;
    for (const tile of tiles.values()) {
      for (const l of tile.lines)
        if (
          near(l[0], l[1], 340) ||
          near(l[2], l[3], 340) ||
          near((l[0] + l[2]) / 2, (l[1] + l[3]) / 2, 340)
        )
          lines.push(l);
      for (const b of tile.buildings)
        if (b[3].some(([a, b]) => near(a, b, 265))) buildings.push(b);
      for (const o of tile.objects) if (near(o[0], o[1], 220)) objects.push(o);
      for (const a of tile.areas)
        if (a[2].some((p) => near(...p, 320)) || contains(x, z, a[2]))
          areas.set(a[0], a);
    }
    return {
      lines,
      relief,
      buildings,
      objects,
      areas: [...areas.values()],
      height,
      spots: places.filter((p) => near(p.x, p.z, 235)),
      valid: (a, b) => tiles.has(key(a, b)),
    };
  }
  return { manifest, places, roads, load };
}

// Each entry carries the original OSM way ID so a stale patch cannot silently
// modify a different street after a data refresh.
export function applySections(tile, sections = []) {
  for (const [i, osm, w] of sections) {
    const l = tile.lines[i];
    if (l?.[4] === "road" && l[10] === osm && w > l[5] && !l[9]?.width)
      l[5] = w;
  }
}
