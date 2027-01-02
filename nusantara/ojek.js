// A straight section of OSM way 366974350 in the Sleman rice fields.
const dx = 134.2,
  dz = -153.7,
  length = Math.hypot(dx, dz);
export const heading = Math.atan2(-dx, -dz);
export function point(at, side = 0) {
  return {
    x: 11610.8 + (dx * at + dz * side) / length,
    z: 25841.5 + (dz * at - dx * side) / length,
  };
}
export const pickup = point(47, 1.1),
  destination = point(185, 1.1);
const waitAt = point(47, 3.51);
export function ojek(actor) {
  const body = actor.body;
  let stage = 0,
    boarding = 0;
  body.visible = false;
  function reset() {
    body.visible = false;
    stage = 0;
    boarding = 0;
  }
  function blocked(x, z, r) {
    return stage === 0 && Math.hypot(x - waitAt.x, z - waitAt.z) < r + 0.28;
  }
  function update({ x, z, ground, angle, lean, speed, dt, clock, map }) {
    body.visible = true;
    const target = stage === 2 ? destination : pickup;
    const distance = Math.hypot(x - target.x, z - target.z);
    const inZone = distance <= (stage === 2 ? 10 : 6);
    const stopped = inZone && Math.abs(speed) < 0.8;
    if (stage === 0) {
      body.position.set(waitAt.x, map.height(waitAt.x, waitAt.z), waitAt.z);
      body.rotation.set(0, Math.atan2(waitAt.x - x, waitAt.z - z), 0);
      actor.pose(clock * 3, 0.06, false, 0, 1, "wave", 0.82, clock);
      if (stopped) {
        stage = 1;
        return { line: "Tunggu penumpang naik" };
      }
    } else if (stage === 1) {
      boarding += dt;
      const f = Math.min(1, boarding / 1.2);
      const a = x + 0.55 * Math.sin(angle),
        b = z + 0.55 * Math.cos(angle);
      body.position.set(
        waitAt.x + (a - waitAt.x) * f,
        ground,
        waitAt.z + (b - waitAt.z) * f,
      );
      body.rotation.y = Math.atan2(waitAt.x - x, waitAt.z - z);
      actor.pose(clock * 10, 0.7, false, 0, 1, "", 0, clock);
      if (f === 1) {
        stage = 2;
        return { depart: true, line: "Antar penumpang ke ujung sawah" };
      }
      return { line: "Penumpang sedang naik" };
    } else if (stage === 3) {
      boarding += dt;
      const f = Math.min(1, boarding / 1.15);
      const a = x + 0.54 * Math.sin(angle),
        b = z + 0.54 * Math.cos(angle);
      const u = a - 2.5 * Math.cos(heading) * f;
      const v = b + 2.5 * Math.sin(heading) * f;
      body.position.set(u, map.height(u, v), v);
      body.rotation.set(0, heading + Math.PI / 2, 0);
      actor.pose(clock * 9, 0.72, false, 0, 1, "", 0, clock);
      return f === 1 ? { done: true } : { line: "Penumpang turun" };
    } else {
      body.position.set(
        x + 0.54 * Math.sin(angle),
        ground + 0.015,
        z + 0.54 * Math.cos(angle),
      );
      body.rotation.set(0, angle, lean, "YXZ");
      actor.pose(clock, 0, true, 0, 1, "passenger", 1, clock);
      if (stopped) {
        stage = 3;
        boarding = 0;
        return { line: "Penumpang turun" };
      }
    }
    return {
      target,
      distance,
      line:
        (inZone || (distance < 13 && Math.abs(speed) > 6)
          ? "Rem sampai berhenti"
          : stage === 0
            ? "Jemput penumpang"
            : "Antar penumpang") +
        "  ·  " +
        Math.round(distance) +
        " m",
    };
  }
  return {
    body,
    reset,
    blocked,
    update,
    get boarding() {
      return stage === 1 || stage === 3;
    },
  };
}
