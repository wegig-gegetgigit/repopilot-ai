// Shared colours and fog for the three visual states. No extra light, texture,
// post-processing pass or per-frame allocation is needed for golden hour.
export const palettes = Object.freeze({
  day: Object.freeze({
    label: "Siang", sky: 0xffffff, horizonTint: 0xffffff, ambientColor: 0xe5efff,
    groundColor: 0xe2bf94, sunColor: 0xffebc7, fogColor: 0xb7c9d5,
    ambient: 2.05, sun: 2.8, geoAmbient: 1.37, geoSun: 3.43,
    templeAmbient: 1.36, templeSun: 3.48,
    solar: Object.freeze({ x: -36, y: 38, z: 27, projectionX: 0.95, projectionZ: -0.71 }),
  }),
  golden: Object.freeze({
    label: "Sore", sky: 0xffd9b5, horizonTint: 0xffd6b6, ambientColor: 0xd8e6ff,
    groundColor: 0xd4aa79, sunColor: 0xffbf7d, fogColor: 0xc6af99,
    ambient: 1.68, sun: 2.48, geoAmbient: 1.22, geoSun: 2.82,
    templeAmbient: 1.22, templeSun: 2.88,
    solar: Object.freeze({ x: -36, y: 30, z: 27, projectionX: 1.2, projectionZ: -0.9 }),
  }),
  night: Object.freeze({
    label: "Malam", sky: 0x182349, horizonTint: 0xffffff, ambientColor: 0x839adb,
    groundColor: 0xe2bf94, sunColor: 0x97baff, fogColor: 0x182842,
    ambient: 0.82, sun: 0.42, geoAmbient: 0.96, geoSun: 0.35,
    templeAmbient: 0.96, templeSun: 0.35,
    solar: Object.freeze({ x: -36, y: 38, z: 27, projectionX: 0.95, projectionZ: -0.71 }),
  }),
});

export function visualMode(dark, golden = false) {
  return dark ? "night" : golden ? "golden" : "day";
}

export function fogDensity(mode, geo, visiting = false, panorama = false, low = false) {
  if (!geo) return mode === "night" ? 0.011 : mode === "golden" ? 0.0042 : 0.0038;
  if (visiting) {
    if (mode === "night") return 0.006;
    if (mode === "golden") return panorama ? 0.0029 : 0.0058;
    return panorama ? 0.0024 : 0.0055;
  }
  if (mode === "night") return 0.019;
  if (mode === "golden") return low ? 0.0076 : 0.0051;
  return low ? 0.0082 : 0.0054;
}

// Only one point light follows the nearest lamp. A linear scan preserves
// stable tie order and avoids copying and sorting every lamp on each frame.
export function nearestLamp(lamps, p, previous = null) {
  let closest, best = Infinity;
  for (const lamp of lamps) {
    const d = (lamp.x - p.x) ** 2 + (lamp.y - p.y) ** 2 + (lamp.z - p.z) ** 2;
    if (d < best) {
      closest = lamp;
      best = d;
    }
  }
  // Hysteresis prevents rapid swaps around equidistant street lamps.
  if (previous && lamps.includes(previous)) {
    const d = (previous.x-p.x)**2 + (previous.y-p.y)**2 + (previous.z-p.z)**2;
    if (d <= (Math.sqrt(best)+2.5)**2) return previous;
  }
  return closest;
}
