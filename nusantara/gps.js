import { readData } from "./geography.js";
// Directed road graph in decimetres. Ignore disconnected driveway fragments.
export function roadNetwork(buffer) {
  const a = new Int32Array(buffer),
    n = a[0],
    offset = 2 + 2 * n,
    edges = offset + n + 1;
  const x = (i) => a[2 + i * 2] / 10,
    z = (i) => a[3 + i * 2] / 10;
  const parent = new Int32Array(n).fill(-1);
  function root(i) {
    while (parent[i] >= 0) i = parent[i];
    return i;
  }
  for (let i = 0; i < n; i++)
    for (let k = a[offset + i]; k < a[offset + i + 1]; k++) {
      let u = root(i),
        v = root(a[edges + 2 * k]);
      if (u === v) continue;
      if (parent[u] > parent[v]) [u, v] = [v, u];
      parent[u] += parent[v];
      parent[v] = u;
    }
  let largest = 0;
  for (let i = 1; i < n; i++) if (parent[i] < parent[largest]) largest = i;
  const valid = new Uint8Array(n);
  for (let i = 0; i < n; i++) valid[i] = root(i) === largest;
  const cost = new Float64Array(n),
    prev = new Int32Array(n);
  function snap(p) {
    let best = 400 ** 2,
      point;
    for (let i = 0; i < n; i++)
      if (valid[i]) {
        const u = x(i),
          v = z(i);
        for (let k = a[offset + i]; k < a[offset + i + 1]; k++) {
          const j = edges + 2 * k,
            t = a[j],
            dx = x(t) - u,
            dz = z(t) - v;
          const f = Math.max(
            0,
            Math.min(
              1,
              ((p.x - u) * dx + (p.z - v) * dz) / (dx * dx + dz * dz || 1),
            ),
          );
          const X = u + dx * f,
            Z = v + dz * f,
            d = (X - p.x) ** 2 + (Z - p.z) ** 2;
          if (d < best) {
            best = d;
            point = { x: X, z: Z, i, t, f };
          }
        }
      }
    if (point) {
      const { i, t } = point;
      for (let k = a[offset + t]; k < a[offset + t + 1]; k++)
        if (a[edges + 2 * k] === i) point.reverse = true;
    }
    return point;
  }
  function assemble(points) {
    let d = 0;
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i],
        q = points[i + 1];
      if (q) d += Math.hypot(q.x - p.x, q.z - p.z);
      p.remaining = d;
    }
    return points.filter(
      (p, i) => !i || points[i - 1].remaining > p.remaining + 0.001,
    );
  }
  return (start, end) => {
    const A = snap(start),
      B = snap(end);
    if (!A || !B) return [];
    if (A.i === B.i && A.t === B.t && (A.reverse || A.f <= B.f))
      return assemble([A, B]);
    cost.fill(Infinity);
    const distance = (i, p) => Math.hypot(x(i) - p.x, z(i) - p.z);
    const heap = [];
    function push(id, g) {
      const item = { id, g, f: g + distance(id, B) };
      let i = heap.length;
      while (i && heap[(i - 1) >> 1].f > item.f) {
        heap[i] = heap[(i - 1) >> 1];
        i = (i - 1) >> 1;
      }
      heap[i] = item;
    }
    function seed(i) {
      prev[i] = -1;
      cost[i] = distance(i, A);
      push(i, cost[i]);
    }
    seed(A.t);
    if (A.reverse || !A.f) seed(A.i);
    while (heap.length) {
      const { id, g } = heap[0],
        last = heap.pop();
      if (heap.length) {
        let i = 0;
        while (i * 2 + 1 < heap.length) {
          let j = i * 2 + 1;
          if (j + 1 < heap.length && heap[j + 1].f < heap[j].f) j++;
          if (heap[j].f >= last.f) break;
          heap[i] = heap[j];
          i = j;
        }
        heap[i] = last;
      }
      if (g !== cost[id]) continue;
      if (id === B.i || ((B.reverse || B.f === 1) && id === B.t)) {
        const path = [B];
        for (let i = id; i !== -1; i = prev[i]) path.push({ x: x(i), z: z(i) });
        path.push(A);
        return assemble(path.reverse());
      }
      for (let k = a[offset + id]; k < a[offset + id + 1]; k++) {
        const j = edges + 2 * k,
          v = a[j],
          d = g + (Math.hypot(x(id) - x(v), z(id) - z(v)) * a[j + 1]) / 100;
        if (d < cost[v]) {
          cost[v] = d;
          prev[v] = id;
          push(v, d);
        }
      }
    }
    return [];
  };
}
let graph;
export async function route(start, end) {
  graph ??= readData("network", true)
    .then(roadNetwork)
    .catch((e) => {
      graph = null;
      throw e;
    });
  return (await graph)(start, end);
}
export function advance(path, p) {
  // Start and destination can snap to the same road point. Measure proximity
  // even when there is no remaining segment, instead of repeatedly rerouting.
  if (path.length === 1) return Math.hypot(p.x - path[0].x, p.z - path[0].z);
  let best = Infinity,
    head,
    index;
  for (let i = 1; i < path.length && i <= 24; i++) {
    const a = path[i - 1],
      b = path[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const f = Math.max(
      0,
      Math.min(
        1,
        ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1),
      ),
    );
    const x = a.x + f * dx,
      z = a.z + f * dz,
      d = Math.hypot(p.x - x, p.z - z);
    if (d < best) {
      best = d;
      index = i;
      head = { x, z, remaining: b.remaining + (1 - f) * Math.hypot(dx, dz) };
    }
  }
  if (head && best < 34) path.splice(0, index, head);
  return best;
}
export function drawPath(c, path, X = (x) => x, Y = (z) => z) {
  if (path.length < 2) return;
  c.save();
  c.beginPath();
  for (const p of path) c.lineTo(X(p.x), Y(p.z));
  c.lineJoin = c.lineCap = "round";
  c.lineWidth = 8;
  c.strokeStyle = "#0f222e";
  c.stroke();
  c.lineWidth = 4.5;
  c.strokeStyle = "#38efff";
  c.stroke();
  c.restore();
}
