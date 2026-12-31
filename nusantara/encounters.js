// Resolve contact at the extension of the arm, after the wind-up.
export function inReach(p, q, clear) {
  const x = q.x - p.x,
    z = q.z - p.z,
    d = Math.hypot(x, z);
  return (
    d <= 1.59 &&
    d > 0.03 &&
    Math.abs(p.y - q.y) < 0.9 &&
    (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d > 0.43 &&
    clear(p.x, p.z, q)
  );
}
export function strikes() {
  let age = 1,
    side = -1,
    queued = false;
  return {
    begin() {
      if (age < 0.46) return false;
      age = 0;
      side = -side;
      queued = true;
      return true;
    },
    reset() {
      age = 1;
      queued = false;
    },
    step(dt) {
      age += dt;
      if (!queued || age < 0.145) return false;
      queued = false;
      return true;
    },
    get arm() {
      return age < 0.45 ? side : 0;
    },
    get weight() {
      return Math.sin(
        Math.PI *
          Math.min(1, age < 0.16 ? age / 0.32 : 0.5 + (age - 0.16) / 0.58),
      );
    },
  };
}
