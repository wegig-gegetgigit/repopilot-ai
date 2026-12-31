import { contains } from "./geography.js";
export function segmentDistance(x, z, a, b, u, v) {
  const dx = u - a,
    dz = v - b;
  const t = Math.max(
    0,
    Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)),
  );
  return Math.hypot(x - a - t * dx, z - b - t * dz);
}
// Index solid outlines and obstacles in metre coordinates. Only nearby cells
// are queried, even when the current tile contains thousands of buildings.
export function collisionGrid() {
  const grid = new Map();
  const cell = (n) => Math.floor(n / 8);
  function add(a, b, u, v, test) {
    for (let i = cell(a - 1.1); i <= cell(u + 1.1); i++)
      for (let j = cell(b - 1.1); j <= cell(v + 1.1); j++) {
        const key = i * 65536 + j;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(test);
      }
  }
  function line(a, b, u, v, width = 0.1) {
    add(
      Math.min(a, u) - width,
      Math.min(b, v) - width,
      Math.max(a, u) + width,
      Math.max(b, v) + width,
      (x, z, r) => segmentDistance(x, z, a, b, u, v) < width + r,
    );
  }
  function building(ring) {
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1]);
    add(
      Math.min(...xs),
      Math.min(...zs),
      Math.max(...xs),
      Math.max(...zs),
      (x, z, r) => {
        if (contains(x, z, ring)) return true;
        for (let i = 0; i < ring.length; i++) {
          const p = ring[i],
            q = ring[(i + 1) % ring.length];
          if (segmentDistance(x, z, p[0], p[1], q[0], q[1]) < r) return true;
        }
        return false;
      },
    );
  }
  function blocked(x, z, r = 0.29) {
    const tests = grid.get(cell(x) * 65536 + cell(z));
    if (tests) for (const test of tests) if (test(x, z, r)) return true;
    return false;
  }
  return { blocked, building, line, post: (x, z, r) => line(x, z, x, z, r) };
}
// Long vehicles use overlapping circles along the wheelbase.
export function occupied(x, z, yaw, kind, blocked) {
  const radius = kind === "van" ? 0.94 : kind === "bike" ? 0.36 : 0.29;
  if (blocked(x, z, radius)) return true;
  if (!kind) return false;
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  for (const t of kind === "van"
    ? [-1.18, -0.6, 0.6, 1.18]
    : [-0.66, -0.33, 0.33, 0.66]) {
    if (blocked(x + t * dx, z + t * dz, radius)) return true;
  }
  return false;
}
export function touches(obj, kind, x, z, r) {
  const { position: p, rotation: q } = obj;
  const l = kind === "van" ? 1.16 : kind === "bike" ? 0.65 : 0;
  const dx = l * Math.sin(q.y),
    dz = l * Math.cos(q.y);
  return (
    segmentDistance(x, z, p.x - dx, p.z - dz, p.x + dx, p.z + dz) <
    r + (kind === "van" ? 0.91 : kind === "bike" ? 0.33 : 0.26)
  );
}
// Check intermediate positions and rotations so a long frame cannot skip a fence.
export function sweep(x, z, angle, dx, dz, turn, kind, blocked) {
  const n = Math.max(
    1,
    Math.ceil((Math.hypot(dx, dz) + Math.abs(turn) * 2) / 0.13),
  );
  let stopped = false;
  for (let i = 0; i < n; i++) {
    const next = angle + turn / n;
    if (!occupied(x, z, next, kind, blocked)) angle = next;
    const a = x + dx / n,
      b = z + dz / n;
    if (!occupied(a, b, angle, kind, blocked)) {
      x = a;
      z = b;
    } else if (!kind && !occupied(a, z, angle, kind, blocked)) x = a;
    else if (!kind && !occupied(x, b, angle, kind, blocked)) z = b;
    else {
      stopped = true;
      break;
    }
  }
  return { x, z, angle, stopped };
}
