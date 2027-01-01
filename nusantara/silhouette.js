import * as T from "three";

// Project the live joints onto a small ground decal. Static scenery can keep its
// shadow atlas cached while the player's stride and arms move independently.
export function silhouette(scene, hero) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.lineCap = "round";
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const geometry = new T.PlaneGeometry(4, 4, 4, 4).rotateX(-Math.PI / 2);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  mesh.visible = false;
  scene.add(mesh);
  const v = new T.Vector3(),
    pos = geometry.attributes.position;
  let projectionX = 0.95,
    projectionZ = -0.71;
  const project = (o, y = 0, z = 0) => {
    v.set(0, y, z).applyMatrix4(o.matrixWorld).sub(hero.body.position);
    return [
      (v.x + projectionX * v.y + 1.25) * 32,
      (v.z + projectionZ * v.y + 2.55) * 32,
    ];
  };
  function stroke(a, b, r) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = r * 32;
    ctx.stroke();
  }
  let next = 0;
  return {
    mesh,
    update(height, time, show, solar) {
      mesh.visible = show;
      if (!show) return;
      if (
        solar && (solar.projectionX !== projectionX || solar.projectionZ !== projectionZ)
      ) {
        projectionX = solar.projectionX;
        projectionZ = solar.projectionZ;
        next = 0;
      }
      const { x, y, z } = hero.body.position;
      mesh.position.set(x + 0.75, y, z - 0.55);
      if (time < next) return;
      next = time + 0.04;
      hero.body.updateMatrixWorld(true);
      ctx.clearRect(0, 0, 128, 128);
      ctx.strokeStyle = "#0d1726";
      stroke(project(hero.torso), project(hero.neck, -0.12), 0.41);
      stroke(project(hero.neck), project(hero.neck, 0.15), 0.25);
      for (const { leg, shin, shoe, arm, fore } of hero.legs) {
        stroke(project(leg), project(shin), 0.19);
        stroke(project(shin), project(shoe), 0.14);
        stroke(project(shoe), project(shoe, 0, -0.17), 0.14);
        stroke(project(arm), project(fore), 0.16);
        stroke(project(fore), project(fore, -0.35), 0.11);
      }
      map.needsUpdate = true;
      for (let i = 0; i < pos.count; i++)
        pos.setY(
          i,
          height(mesh.position.x + pos.getX(i), mesh.position.z + pos.getZ(i)) -
            y +
            0.045,
        );
      pos.needsUpdate = true;
    },
  };
}
