// Budget the canvas and the map separately. Never use render quality to change collisions.
export const profiles = {
  eco: { title: "Hemat", pixels: 480000, maxRatio: 1, minScale: 0.74 },
  low: { title: "Ringan", pixels: 890000, maxRatio: 1.25, minScale: 0.88 },
  balanced: {
    title: "Seimbang",
    pixels: 1440000,
    maxRatio: 1.25,
    minScale: 0.8,
  },
  high: { title: "Detail", pixels: 3600000, maxRatio: 2, minScale: 1 },
};
export function automaticProfile({ memory, cores, touch }) {
  if (
    memory <= 2 ||
    cores <= 2 ||
    (touch && (!memory || memory <= 4 || cores <= 4))
  )
    return "eco";
  if (touch || cores <= 4 || memory <= 4) return "low";
  // Browsers may cap reported deviceMemory at 8 GiB or omit it entirely.
  if (!memory || memory <= 8) return "balanced";
  return "high";
}
export function pixelRatio(profile, width, height, ratio, scale) {
  const { pixels, maxRatio, minScale } = profiles[profile];
  return (
    Math.min(
      profile === "high" ? Math.max(1.25, ratio) : ratio,
      maxRatio,
      Math.sqrt(pixels / (width * height)),
    ) * Math.max(minScale, Math.min(1, scale))
  );
}
