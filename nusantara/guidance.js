import * as T from "three";
// Fixed pool for the next stretch of the marked road. Project each arrow on the local slope.
export function guidance(scene) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.83, 0, 0.6, 0, 0, -0.36, 0.83, 0, 0.6, 0.83, 0, 0.19, 0, 0, -0.77,
        -0.83, 0, 0.19,
      ],
      3,
    ),
  );
  geometry.setIndex([0, 1, 4, 0, 4, 5, 1, 2, 3, 1, 3, 4]);
  const arrows = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0x4dfaff,
      transparent: true,
      opacity: 0.86,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    12,
  );
  arrows.frustumCulled = false;
  arrows.count = 0;
  scene.add(arrows);
  const temp = new T.Object3D();
  return (path, map) => {
    arrows.count = 0;
    for (let i = 1; i < path.length && arrows.count < 12; i++) {
      const a = path[i - 1],
        b = path[i],
        len = a.remaining - b.remaining;
      if (len < 0.01) continue;
      const dx = (b.x - a.x) / len,
        dz = (b.z - a.z) / len;
      for (let d = a.remaining % 7; d < len && arrows.count < 12; d += 7) {
        const ahead = path[0].remaining - a.remaining + d;
        if (ahead < 4 || ahead > 88) continue;
        const x = a.x + dx * d,
          z = a.z + dz * d;
        temp.position.set(x, map.height(x, z) + 0.126, z);
        temp.rotation.set(
          Math.atan2(
            map.height(x + dx, z + dz) - map.height(x - dx, z - dz),
            2,
          ),
          Math.atan2(-dx, -dz),
          0,
          "YXZ",
        );
        temp.updateMatrix();
        arrows.setMatrixAt(arrows.count++, temp.matrix);
      }
    }
    arrows.visible = arrows.count > 0;
    if (arrows.visible) arrows.instanceMatrix.needsUpdate = true;
  };
}
