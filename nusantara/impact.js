// Closest approach in relative coordinates catches a fast scooter between frames.
export function contact(previous, dx, dz, dt, radius) {
  const vx = dx - previous.x,
    vz = dz - previous.z,
    travel = vx * vx + vz * vz;
  if (!(dt > 0) || travel < 1e-7 || travel > (dt * 46 + 0.4) ** 2) return null;
  const t = Math.min(
    1,
    Math.max(0, -(previous.x * vx + previous.z * vz) / travel),
  );
  if (
    previous.x * vx + previous.z * vz >= 0 ||
    Math.hypot(previous.x + t * vx, previous.z + t * vz) > radius
  )
    return null;
  const length = Math.sqrt(travel);
  if (length / dt < 0.48) return null;
  return {
    nx: vx / length,
    nz: vz / length,
    strength: Math.min(1, length / dt / 12),
  };
}
export function createReactions() {
  let states = new WeakMap(),
    recoil = 0;
  function state(object) {
    if (!states.has(object))
      states.set(object, { age: 10, clock: 0, previous: null });
    return states.get(object);
  }
  function clock(object, dt) {
    const s = state(object);
    s.age += dt;
    if (s.age >= s.wait || !s.wait) s.clock += dt;
    return s.clock;
  }
  function respond(o, kind, player, dt, pose, blocked = () => false) {
    const s = state(o);
    if (!o.visible) {
      s.previous = null;
      return;
    }
    const dx = player.x - o.position.x,
      dz = player.z - o.position.z;
    const walk = kind === "walk",
      van = kind === "van";
    const radius =
      (player.ride ? 0.61 : 0.31) + (walk ? 0.32 : van ? 1.15 : 0.53);
    const hit =
      s.pending ||
      (s.previous &&
        s.age > 1.8 &&
        Math.abs(player.y - o.position.y) < 1.65 &&
        contact(s.previous, dx, dz, dt, radius));
    s.pending = null;
    s.previous = { x: dx, z: dz };
    if (hit) {
      s.age = 0;
      s.wait = walk ? 0.66 + hit.strength * 0.77 : 0.54;
      s.strength = hit.strength;
      const sign = hit.nz * dx - hit.nx * dz >= 0 ? 1 : -1;
      const shove = walk ? 0.51 + hit.strength * 0.81 : van ? 0.15 : 0.49;
      s.x = (hit.nx * 0.55 - hit.nz * sign * 0.86) * shove;
      s.z = (hit.nz * 0.55 + hit.nx * sign * 0.86) * shove;
      s.sign = sign;
      if (blocked(o.position.x + s.x, o.position.z + s.z)) {
        s.x = 0;
        s.z = 0;
      }
      recoil = Math.max(recoil, 0.24 + 0.7 * hit.strength);
    }
    if (s.age >= 1.8) return;
    const ease = Math.min(1, s.age / 0.16) * Math.min(1, (1.8 - s.age) / 0.8);
    const impulse = ease * (0.43 + 0.57 * s.strength);
    o.position.x += s.x * ease;
    o.position.z += s.z * ease;
    if (walk) {
      o.rotation.y +=
        Math.atan2(
          Math.sin(Math.atan2(-dx, -dz) - o.rotation.y),
          Math.cos(Math.atan2(-dx, -dz) - o.rotation.y),
        ) * ease;
      pose(s.age * 14, 0.4 * ease, false, impulse, s.sign);
    } else {
      o.rotation.z = s.sign * impulse * (van ? 0.045 : 0.53);
      o.rotation.y += s.sign * impulse * (van ? 0.04 : 0.38);
      o.rotation.x =
        -Math.sin(Math.min(1, s.age / 0.42) * Math.PI) * (van ? 0.045 : 0.13);
    }
    return hit;
  }
  return {
    clock,
    respond,
    pause(o, duration) {
      const s = state(o);
      s.wait = Math.max(s.wait || 0, s.age + duration);
    },
    strike(o, vx, vz) {
      const s = state(o),
        v = Math.hypot(vx, vz);
      if (s.age > 1.8 && v > 0.45)
        s.pending = { nx: vx / v, nz: vz / v, strength: Math.min(1, v / 12) };
    },
    reset() {
      states = new WeakMap();
      recoil = 0;
    },
    tick(dt) {
      recoil = Math.max(0, recoil - dt * 1.8);
      return recoil;
    },
  };
}
