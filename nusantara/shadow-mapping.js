// Bounded, player-following shadow map; visual-only, never changes collision.
import * as T from "three";
export const shadowProfiles = Object.freeze({
  eco: {
    size: 512,
    extent: 22,
    interval: 65,
    actorRadius: 19,
    actors: 4,
    spot: 256,
    bias: -0.0008,
    normalBias: 0.045,
    radius: 1,
  },
  low: {
    size: 1024,
    extent: 34,
    interval: 48,
    actorRadius: 35,
    actors: 10,
    spot: 256,
    bias: -0.00055,
    normalBias: 0.04,
    radius: 1.25,
  },
  balanced: {
    size: 1536,
    extent: 46,
    interval: 38,
    actorRadius: 48,
    actors: 16,
    spot: 512,
    bias: -0.00042,
    normalBias: 0.032,
    radius: 1.7,
  },
  high: {
    size: 2048,
    extent: 62,
    interval: 28,
    actorRadius: 70,
    actors: 32,
    spot: 768,
    bias: -0.0003,
    normalBias: 0.026,
    radius: 2,
  },
});

export function shadowBudget(profile, pressure = 0, panorama = false) {
  const base = shadowProfiles[profile] || shadowProfiles.low;
  return {
    ...base,
    extent: panorama ? Math.max(115, base.extent) : base.extent,
    interval: base.interval * (pressure ? 3 : 1),
    actors: pressure ? Math.max(2, Math.floor(base.actors * 0.6)) : base.actors,
  };
}

// Snap in the shadow camera's own light-space right/up axes (not world X/Z).
export function snappedTarget(position, solar, extent, size) {
  const n = new T.Vector3(solar.x, solar.y, solar.z).normalize();
  const right = new T.Vector3(0, 1, 0).cross(n).normalize();
  const up = new T.Vector3().crossVectors(n, right).normalize();
  const p = new T.Vector3(position.x, position.y, position.z);
  const step = (2 * extent) / size;
  p.addScaledVector(
    right,
    Math.round(p.dot(right) / step) * step - p.dot(right),
  );
  p.addScaledVector(up, Math.round(p.dot(up) / step) * step - p.dot(up));
  return { target: p, direction: n };
}

// Only opaque/alpha-cutout lit 3D surfaces should receive shadows. Transparent
// decals, guide arrows, sky and additive effects are excluded. Glowing solid
// meshes may still occlude light without being artificially darkened.
export function shadowSurface(mesh) {
  if (!mesh?.isMesh) return { cast: false, receive: false };
  const materials = Array.isArray(mesh.material)
    ? mesh.material
    : [mesh.material];
  const solid = materials.some(
    (m) => m && (!m.transparent || m.alphaTest > 0) && m.depthWrite !== false,
  );
  const lit = materials.some(
    (m) =>
      m &&
      !m.isMeshBasicMaterial &&
      !m.isShaderMaterial &&
      !m.isShadowMaterial &&
      (!m.transparent || m.alphaTest > 0) &&
      m.depthWrite !== false,
  );
  return { cast: solid, receive: lit };
}
export function setShadowSurfaces(root, casts = true, receives = true) {
  root?.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const s = shadowSurface(mesh);
    mesh.castShadow = casts && s.cast;
    mesh.receiveShadow = receives && s.receive;
  });
}
export function selectShadowActors(actors, position, budget, wasActive = () => false) {
  return [...new Set(actors.filter(Boolean))]
    .filter((o) => o.visible && o.position)
    .map((o) => ({
      o,
      d: Math.hypot(o.position.x - position.x, o.position.z - position.z),
    }))
    .filter(({ d, o }) => d <= budget.actorRadius + (wasActive(o) ? 3 : 0))
    .sort(
      (a, b) =>
        Number(Boolean(b.o.userData.shadowPriority)) -
          Number(Boolean(a.o.userData.shadowPriority)) ||
        (a.d - (wasActive(a.o) ? 3 : 0)) - (b.d - (wasActive(b.o) ? 3 : 0)) ||
        a.o.id - b.o.id,
    )
    .slice(0, budget.actors)
    .map(({ o }) => o);
}
export function configureMap(light, size, extent, bias, normalBias, radius) {
  const sh = light.shadow;
  if (sh.mapSize.x !== size || sh.mapSize.y !== size) {
    sh.map?.dispose();
    sh.map = null;
    sh.mapPass?.dispose();
    sh.mapPass = null;
    sh.mapSize.set(size, size);
  }
  if (light.isDirectionalLight) {
    Object.assign(sh.camera, {
      left: -extent,
      right: extent,
      top: extent,
      bottom: -extent,
      near: 0.25,
      far: extent * 4 + 140,
    });
  }
  sh.camera.updateProjectionMatrix();
  sh.bias = bias;
  sh.normalBias = normalBias;
  sh.radius = radius;
  light.castShadow = true;
}
export function createShadowMapper(gl, sun, nightSpot) {
  let profile = "low",
    pressure = 0,
    panorama = false,
    configured = "",
    last = -Infinity;
  const active = new WeakMap();
  function configure(next, heavy = false) {
    profile = next;
    pressure = Number(heavy);
    configured = "";
    last = -Infinity;
    gl.shadowMap.enabled = true;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.type = T.PCFShadowMap;
  }
  function update(
    time,
    position,
    solar,
    actors,
    force = false,
    wide = false,
    dark = false,
    lampPosition = null,
  ) {
    const b = shadowBudget(profile, pressure, wide);
    const key = profile + "/" + b.extent;
    if (configured !== key) {
      configureMap(sun, b.size, b.extent, b.bias, b.normalBias, b.radius);
      if (nightSpot) {
        configureMap(nightSpot, b.spot, 0, -0.001, 0.035, 1);
        nightSpot.shadow.camera.near = 0.2;
        nightSpot.shadow.camera.far = 30;
        nightSpot.shadow.camera.updateProjectionMatrix();
      }
      configured = key;
      force = true;
    }
    if (wide !== panorama) {
      panorama = wide;
      force = true;
    }
    if (!force && time - last < b.interval) return false;
    last = time;
    const all = [...new Set(actors.filter(Boolean))],
      chosen = new Set(selectShadowActors(all, position, b, (o) => active.get(o) === true));
    for (const actor of all) {
      const on = chosen.has(actor);
      if (active.get(actor) !== on) {
        setShadowSurfaces(actor, on, true);
        active.set(actor, on);
      }
    }
    const { target, direction } = snappedTarget(
      position,
      solar,
      b.extent,
      b.size,
    );
    sun.target.position.copy(target);
    sun.position.copy(target).addScaledVector(direction, b.extent * 1.7 + 36);
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    if (nightSpot) {
      nightSpot.visible = dark;
      // The spot transform and cached depth texture must belong to the same frame.
      if (dark && lampPosition) {
        nightSpot.position.copy(lampPosition);
        nightSpot.target.position.copy(lampPosition);
        nightSpot.target.position.y -= 8;
        nightSpot.target.updateMatrixWorld();
        nightSpot.updateMatrixWorld();
      }
    }
    gl.shadowMap.needsUpdate = true;
    return true;
  }
  return {
    configure,
    update,
    budget: () => shadowBudget(profile, pressure, panorama),
    active: (o) => active.get(o) === true,
  };
}
