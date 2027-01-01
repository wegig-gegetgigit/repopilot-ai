import * as T from "three";

// S08E110: geographic north runs towards negative Z, just like the street tiles.
export function elevation(grid, x, z) {
  const a = (0.2177 + x / 110340) * 600,
    b = (0.477 + z / 110600) * 600;
  if (a < 0 || b < 0 || a >= 600 || b >= 600) return 0;
  const i = Math.floor(a),
    j = Math.floor(b),
    u = a - i,
    v = b - j,
    k = i + j * 601;
  return (
    (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) +
    (grid[k + 601] * (1 - u) + grid[k + 602] * u) * v
  );
}

// Project terrain samples onto nested rings inside the camera's depth range.
// Reuse one indexed mesh. The view follows the player between neighbourhood loads.
export function landscape(parent) {
  let geometry;
  const mesh = new T.Mesh(
    undefined,
    new T.MeshBasicMaterial({
      vertexColors: true,
      fog: false,
      side: T.DoubleSide,
    }),
  );
  parent.add(mesh);
  const haze = new T.Color(0xc2d1da),
    green = new T.Color(0x30473c),
    blue = new T.Color(0x4b6381);
  const color = new T.Color();
  return (map, x, z, low) => {
    const n = map.eco ? 160 : low ? 300 : 480,
      rows = map.eco ? 19 : low ? 33 : 48;
    if (geometry?.parameters.widthSegments !== n) {
      mesh.geometry.dispose();
      mesh.geometry = geometry = new T.PlaneGeometry(1, 1, n, rows);
      geometry.setAttribute(
        "color",
        new T.BufferAttribute(
          new Float32Array(geometry.attributes.position.count * 3),
          3,
        ),
      );
    }
    const { position, color: colors } = geometry.attributes;
    const eye = map.height(x, z) + 2;
    const dem = map.relief;
    for (let i = 0; i <= n; i++) {
      const theta = (2 * Math.PI * i) / n,
        dx = Math.sin(theta),
        dz = Math.cos(theta);
      for (let j = 0; j <= rows; j++) {
        const t = j / rows,
          d = 630 * Math.pow(82, t),
          radius = 265 + 310 * t;
        const X = x + d * dx,
          Z = z + d * dz;
        const h = elevation(dem, X, Z);
        const grade =
          (elevation(dem, X + 190, Z - 147) -
            elevation(dem, X - 190, Z + 147)) /
          470;
        const y =
          j === 0 ? -90 : Math.min(240, (((h - eye) * radius) / d) * 1.28);
        const k = j * (n + 1) + i;
        position.setXYZ(k, radius * dx, y, radius * dz);
        color
          .copy(green)
          .lerp(blue, Math.min(1, d / 13000))
          .multiplyScalar(1 + Math.max(-0.63, Math.min(0.94, grade * 2.2)))
          .lerp(
            haze,
            Math.min(
              0.96,
              0.23 + 0.55 * t + 0.15 * Math.exp(-Math.max(0, y) / 12),
            ),
          );
        colors.setXYZ(k, color.r, color.g, color.b);
      }
    }
    position.needsUpdate = colors.needsUpdate = true;
    geometry.computeBoundingSphere();
  };
}
