import * as T from "three";
import { person } from "./people.js";
import { bake, group, rod, cyl } from "./kit.js";

export const farmer = [-7985, 11983];
export const harvest = [
  farmer,
  [-7991, 11979],
  [-7984, 11971],
  [-7978, 11979],
  farmer,
];
export function fieldWorker(scene) {
  const worker = person(scene, 0x9a632d, 17);
  const body = worker.body;
  const hat = new T.Mesh(
    new T.ConeGeometry(0.352, 0.203, 22),
    new T.MeshLambertMaterial({ color: 0xd7ad61, side: T.DoubleSide }),
  );
  hat.position.set(0, 1.83, 0.01);
  body.add(hat);
  const tools = group(body);
  cyl(tools, 0, 1.731, 0.01, 0.667, 0.018, 0.667, 0x997344);
  rod(tools, [0.3, 0, -0.52], [0.3, 1.21, -0.16], 0.044, 0x826344);
  rod(tools, [0.3, 0.08, -0.51], [0.3, 0.02, -0.74], 0.13, 0x575852);
  bake(tools);
  const bundles = [];
  for (let j = 0; j < 3; j++) {
    const g = group(scene);
    for (let k = 0; k < 23; k++) {
      const x = 0.14 * Math.sin(k * 2.4),
        z = 0.14 * Math.cos(k * 2.4);
      rod(
        g,
        [x, 0.05, z],
        [x * 1.29, 0.91 + 0.16 * Math.sin(k), z * 1.29],
        0.028,
        0xe5bd5e,
      );
    }
    cyl(g, 0, 0.49, 0, 0.347, 0.086, 0.347, 0x78502a);
    bundles.push(bake(g));
  }
  const update = (map, x, z, t, n) => {
    const [a, b] = farmer,
      d = Math.hypot(a - x, b - z);
    body.visible = d < 65;
    if (body.visible) {
      body.position.set(a, map.height(a, b), b);
      body.rotation.y = d < 7 ? Math.atan2(a - x, b - z) : 2.68;
      worker.pose(
        t,
        0,
        false,
        0,
        1,
        d < 5 ? "wave" : "reach",
        0.69 + 0.26 * Math.sin(2 * t),
        t,
      );
    }
    bundles.forEach((g, i) => {
      g.visible = d < 60 && n > 1 && n <= 4 - i;
      if (g.visible) {
        const [a, b] = harvest[i + 1];
        g.position.set(a, map.height(a, b), b);
      }
    });
  };
  update.shadowActors = [body, ...bundles];
  return update;
}
