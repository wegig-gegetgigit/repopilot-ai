import { castIndex } from "./residents.js";
import { routes, delta, lanePoint, reverse } from "./mobility.js";
import { occupied, touches } from "./collision.js";

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const approach = (v, w, k, dt) => v + (w - v) * (1 - Math.exp(-k * dt));
const street = [-28.22, 40, -31.72, 58, "road", 0];
const aisle = [-19, 34, 5, 34, "road", 0];
const offset = (l, side, walk) =>
  walk
    ? l.width < 2.5
      ? 0
      : side * (l.width * 0.5 + (l.width < 4 ? 0.42 : 1.18))
    : l.width * 0.215;
const heading = (l) => Math.atan2(-l.dx, -l.dz);
function closestFirst(graph, x, z, minimum) {
  const p = { x, z };
  return graph.links
    .filter((l) => l.length >= minimum)
    .map((l) => ({ l, d: distance(lanePoint(l, 0.5, 0), p) }))
    .sort((a, b) => a.d - b.d)
    .map((pair) => pair.l);
}
export function traffic(world) {
  const all = [
    ...world.walkers.slice(0, 8).map((actor, i) => ({
      actor,
      o: actor.body,
      walk: true,
      i,
      kind: null,
    })),
    ...world.vehicles.map(({ o, kind }, i) => ({ o, kind, i, walk: false })),
  ];
  let foot,
    road,
    walks,
    lanes,
    low,
    age = 0,
    alun;
  world.resetCrowd = () => {
    for (const w of world.walkers) w.body.visible = false;
    for (const m of all) {
      m.route = null;
      m.o.visible = false;
      m.first = true;
      m.sleep = 0;
      m.cycle = 0;
      m.stuck = 0;
      m.time = 0;
      m.vel = 0;
      m.phase = m.i * 2.37;
    }
  };
  world.resetCrowd();
  world.updateRoads = (map, x, z, reduced) => {
    low = reduced;
    alun = Math.hypot(x, z) < 120;
    foot = routes(alun ? [street, aisle, ...map.lines] : map.lines, true);
    road = routes(map.lines, false);
    walks = closestFirst(foot, x, z, 5);
    lanes = closestFirst(road, x, z, 7);
    if (alun)
      walks = [foot.links[0], foot.links[2], ...walks.filter((l) => l.width)];
  };
  function overlaps(m, x, z, yaw, player, gap = 0) {
    const collision = (a, b, r) =>
      world.blocked(a, b, r) ||
      (world.errand &&
        distance({ x: a, z: b }, world.errand.client) < r + 0.32) ||
      world.playParked(a, b, r) ||
      all.some(
        (n) =>
          n !== m &&
          n.route &&
          n.o.visible &&
          touches(n.o, n.kind, a, b, r + gap),
      ) ||
      occupied(
        player.x,
        player.z,
        player.yaw,
        player.kind,
        (u, v, s) => Math.hypot(a - u, b - v) < r + s + gap,
      );
    return occupied(x, z, yaw, m.kind, collision);
  }
  function spawn(m, player) {
    const { walk, i, first } = m;
    if (walk && world.walkers.length >= 12) {
      const start = castIndex(i, world.cx, world.cz, m.cycle);
      for (let j = 0; j < 12; j++) {
        const actor = world.walkers[(start + j) % 12];
        if (actor.body.visible) continue;
        m.actor = actor;
        m.o = actor.body;
        actor.gesture = actor.point = actor.flinch = actor.flee = 0;
        actor.running = false;
        break;
      }
    }
    const o = m.o;
    const pool = walk
      ? world.eventLane && alun
        ? walks.slice(2)
        : walks
      : lanes;
    const r = walk ? (low ? 46 : 70) : low ? 75 : 109;
    for (let j = 0; j < Math.min(pool.length, 42); j++) {
      const l = pool[(i + j + m.cycle * 5) % pool.length];
      if (m.kind === "van" && l.width < 5.3) continue;
      const side = j % 2 ? -1 : 1;
      const t =
        walk && i === 0 && first
          ? 0.31
          : 0.14 + ((i * 0.237 + j * 0.359 + m.cycle * 0.187 + 0.27) % 0.71);
      const pos = lanePoint(l, t, offset(l, side, walk)),
        d = distance(pos, player);
      if (d > r || d < (first ? (walk ? 2.9 : 7) : walk ? 26 : 46)) continue;
      if (overlaps(m, pos.x, pos.z, heading(l), player, 0.36)) continue;
      m.route = l;
      m.x = pos.x;
      m.z = pos.z;
      m.side = side;
      m.yaw = heading(l);
      m.speed = walk
        ? i === 0
          ? 1.2
          : 1.01 + (i % 5) * 0.103
        : m.kind === "van"
          ? 5.25
          : 5.4 + (i % 4) * 0.75;
      m.vel = m.speed;
      m.wait = 0;
      m.pauseAt = age + 5 + i * 1.7;
      m.blend = 0;
      m.stuck = 0;
      m.first = false;
      m.cycle++;
      o.rotation.set(0, m.yaw, 0, "YXZ");
      o.visible = true;
      o.position.set(m.x, world.map.height(m.x, m.z), m.z);
      return;
    }
    m.first = false;
    m.sleep = 1.4;
    m.cycle++;
  }
  function redirect(m) {
    const old = m.route;
    const next = (m.walk ? foot : road).next(old);
    if (next) {
      m.route = next;
      return;
    }
    if (m.walk) {
      m.route = reverse(old);
      m.side *= -1;
      m.wait = 1.1 + 0.32 * (m.i % 4);
    } else m.ended = true;
  }
  world.animate = (dt, a, b, impact, player, brake) => {
    age += dt;
    for (const m of all) {
      let { o, walk, actor, i, kind } = m;
      if (
        o.userData.claimed ||
        (low && i >= (world.map.eco ? (walk ? 3 : 4) : walk ? 4 : 5))
      ) {
        if (!walk || m.route) o.visible = false;
        m.route = null;
        continue;
      }
      if (!m.route) {
        m.sleep -= dt;
        if (m.sleep <= 0) {
          m.ended = false;
          spawn(m, player);
          ({ o, actor } = m);
        }
        if (!m.route) continue;
      }
      const d = distance(player, m);
      if (
        d > (walk ? (low ? 58 : 87) : low ? 94 : 136) ||
        ((m.ended || m.stuck > 6) && d > 36)
      ) {
        o.visible = false;
        m.route = null;
        m.sleep = 0.3;
        continue;
      }
      const time = impact.clock(o, dt);
      const tick = Math.min(dt, Math.max(0, time - m.time));
      m.time = time;
      if (actor?.gesture > 0) {
        actor.flinch = Math.max(0, (actor.flinch || 0) - dt);
        actor.point = Math.max(0, (actor.point || 0) - dt);
        actor.gesture -= dt;
        o.rotation.y +=
          delta(o.rotation.y, Math.atan2(o.position.x - a, o.position.z - b)) *
          (1 - Math.exp(-8 * dt));
        m.yaw = o.rotation.y;
        m.vel = 0;
        actor.pose(
          age * 5,
          0.02,
          false,
          Math.min(1, actor.flinch * 3),
          1,
          actor.alarmed ? "hands" : actor.point ? "reach" : "wave",
          Math.min(1, actor.gesture * 4),
          age,
        );
        continue;
      }
      if (actor?.flee > 0) {
        if (!actor.running) {
          const end = lanePoint(m.route, 1, offset(m.route, m.side, true));
          if ((end.x - m.x) * (a - m.x) + (end.z - m.z) * (b - m.z) > 0) {
            m.side *= -1;
            m.route = reverse(m.route);
          }
          m.wait = 0;
          actor.running = true;
        }
        actor.flee -= dt;
        if (actor.flee <= 0) actor.running = false;
      }
      if (
        walk &&
        !actor.running &&
        age > m.pauseAt &&
        d > 3.8 &&
        m.route.width > 0
      ) {
        m.pauseAt = age + 13 + (i % 4) * 3;
        m.wait = 1.8 + (i % 3) * 0.54;
      }
      m.wait = Math.max(0, m.wait - dt);
      let target = lanePoint(m.route, 1, offset(m.route, m.side, walk));
      if (distance(target, m) < (walk ? 0.24 : 1.26) && !m.ended) {
        redirect(m);
        target = lanePoint(m.route, 1, offset(m.route, m.side, walk));
      }
      const angle = Math.atan2(m.x - target.x, m.z - target.z);
      const turn = delta(m.yaw, angle);
      const maxTurn = (walk ? 4.2 : 2.25) * dt;
      const yaw = m.yaw + Math.max(-maxTurn, Math.min(maxTurn, turn));
      const slow = Math.max(0, Math.cos(turn));
      let desired =
        m.ended || m.wait > 0
          ? 0
          : (actor?.running ? 3.65 : m.speed) *
            slow *
            (1 + 0.08 * Math.sin(age * 1.3 + i));
      if (!walk) {
        // Brake in advance on the approach to a queue or a pedestrian.
        const ahead = 1.2 + m.vel * 0.37;
        const obstacle = overlaps(
          m,
          m.x - Math.sin(yaw) * ahead,
          m.z - Math.cos(yaw) * ahead,
          yaw,
          player,
          0.16,
        );
        if (obstacle) desired = Math.min(desired, 1.2);
        if (m.ended) desired = 0;
      }
      m.vel = approach(m.vel, desired, desired < m.vel ? 6 : 2.7, dt);
      const stride = Math.min(tick * m.vel, distance(m, target));
      const x = m.x - Math.sin(yaw) * stride,
        z = m.z - Math.cos(yaw) * stride;
      const blocked = overlaps(m, x, z, yaw, player);
      if (!blocked) {
        m.x = x;
        m.z = z;
        m.yaw = yaw;
        m.phase += stride * (walk ? (actor.running ? 2.75 : 4.68) : 1);
        m.stuck = 0;
      } else {
        m.vel = 0;
        m.stuck += dt;
        if (walk && m.stuck > 1) {
          m.side *= -1;
          m.route = reverse(m.route);
          m.wait = 0.35;
          m.stuck = 0;
        }
      }
      o.position.set(m.x, world.map.height(m.x, m.z), m.z);
      o.rotation.set(
        0,
        m.yaw,
        kind === "bike"
          ? (Math.max(-0.18, Math.min(0.18, turn * 0.33)) * m.vel) / 7
          : 0,
        "YXZ",
      );
      if (o.userData.rider) {
        const rider = o.userData.rider;
        rider.rotation.z = approach(
          rider.rotation.z,
          o.rotation.z * 0.56 + 0.025 * Math.sin(age * 1.34 + i),
          6,
          dt,
        );
        rider.rotation.y = approach(
          rider.rotation.y,
          Math.min(0.21, Math.max(-0.21, turn * 0.36)) +
            0.024 * Math.sin(age * 2 + i),
          7,
          dt,
        );
        rider.position.y =
          0.009 * Math.sin(age * 6 + i) * Math.min(1, m.vel * 0.3);
      }
      if (walk) {
        const look =
          m.vel < 0.2 && d < 4 ? Math.atan2(m.x - a, m.z - b) : m.yaw;
        o.rotation.y += delta(m.yaw, look) * 0.32;
        m.blend = approach(
          m.blend,
          Math.min(actor.running ? 1 : 0.76, m.vel * 0.48),
          10,
          dt,
        );
        const pause = m.wait > 0 && !actor.running;
        actor.pose(
          m.phase,
          m.blend,
          false,
          0,
          1,
          pause ? (i % 2 ? "reach" : "wave") : "",
          pause ? 0.44 * Math.min(1, m.wait * 3) * (1 - m.blend) : 0,
          age + i * 1.17,
        );
      }
      if (
        impact.respond(
          o,
          walk ? "walk" : kind,
          player,
          dt,
          actor?.pose,
          world.blocked,
        )
      )
        brake(walk ? "Pejalan kaki" : kind === "van" ? "Angkot" : "Motor");
      // Don't let the reaction clip into a fence or the vehicle that hit it.
      if (
        (o.position.x !== m.x || o.position.z !== m.z) &&
        overlaps(m, o.position.x, o.position.z, m.yaw, player)
      )
        o.position.set(m.x, world.map.height(m.x, m.z), m.z);
    }
  };
}
