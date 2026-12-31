// Build directed road links once per neighbourhood. Actors retain their current
// link across streaming refreshes and select a connected exit at each junction.
const key = (a, b) => a + "," + b;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export function routes(lines, walking) {
  const graph = new Map(),
    links = [];
  function add(line, s) {
    const [a, b, c, d, , width] = line;
    const start = { x: s === 1 ? a : c, z: s === 1 ? b : d },
      end = { x: s === 1 ? c : a, z: s === 1 ? d : b };
    const length = distance(start, end);
    if (length < 0.35) return;
    const route = {
      line,
      start,
      end,
      length,
      width,
      dx: (end.x - start.x) / length,
      dz: (end.z - start.z) / length,
    };
    const id = key(start.x, start.z);
    if (!graph.has(id)) graph.set(id, []);
    graph.get(id).push(route);
    links.push(route);
  }
  for (const l of lines) {
    if (l[4] !== "road" || l[7] === "construction") continue;
    if (
      !walking &&
      (l[5] < 3.4 ||
        ["steps", "pedestrian", "footway", "path", "cycleway"].includes(l[7]))
    )
      continue;
    if (walking && ["motorway", "motorway_link"].includes(l[7])) continue;
    const one = l[9]?.oneway;
    if (walking || one !== "-1") add(l, 1);
    if (walking || !["yes", "1", "true"].includes(one)) add(l, -1);
  }
  function next(prev) {
    const opts = graph.get(key(prev.end.x, prev.end.z)) || [];
    let best,
      score = -1.1;
    for (const l of opts) {
      if (distance(l.end, prev.start) < 0.01) continue;
      const value =
        l.dx * prev.dx +
        l.dz * prev.dz +
        (prev.line[10] === l.line[10] ? 0.19 : 0);
      if (value > score) {
        best = l;
        score = value;
      }
    }
    return best;
  }
  return { links, next };
}
export function lanePoint(link, t, offset) {
  const { start, dx, dz, length } = link;
  return {
    x: start.x + dx * t * length + dz * offset,
    z: start.z + dz * t * length - dx * offset,
  };
}
export function reverse(link) {
  return {
    ...link,
    start: link.end,
    end: link.start,
    dx: -link.dx,
    dz: -link.dz,
  };
}
