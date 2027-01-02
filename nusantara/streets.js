import { addPlanarWater } from "./planar-water.js";
import { createRoadIndex,createRoadHeight,safeRoadside,roadChains,roadProjection } from "./road-surface.js";
import { surfaceTexture } from "./procedural-texture.js";
import { landscape } from "./relief.js";
import {
  budgets,
  selectNear,
  addProceduralTrees,
  addProceduralGrass, grassBudgets, seedAt,
} from "./procedural-geometry.js";
import { gateId, landmarks } from "./lintasan.js";
import { shops as storefronts, shrineId } from "./downtown.js";
import { waterTower, shopFront, liong, promenade } from "./pusat.js";
import { riceField, paddy, breeze } from "./paddy.js";
import { car } from "./cars.js";
import { bazaar } from "./bazaar.js";
import { traffic } from "./traffic.js";
import { collisionGrid } from "./collision.js";
import {
  BX,
  BZ,
  BASE,
  extent,
  temple,
  prepareSite,
  solid,
} from "./borobudur.js";
import * as T from "three";
import {
  paint,
  material,
  group,
  bake,
  part,
  box,
  ball,
  cyl,
  rod,
  wet,
  sky,
} from "./kit.js";
import { cart } from "./world.js";
import { nearest, contains } from "./geography.js";
import { angkot, scooter, person } from "./people.js";

const hash = (x, z) => Math.abs(Math.sin(x * 73.4 + z * 6.221) * 12731) % 1;
const heritage = (l) => /Malioboro|Margo Mulyo/.test(l[6]);
const distance = (x, z, a, b) => Math.hypot(x - a, z - b);
function stroke(c, l, w, col, dash = []) {
  c.beginPath();
  c.moveTo(l[0], l[1]);
  c.lineTo(l[2], l[3]);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.setLineDash(dash);
  c.stroke();
}
// One painted mask over the altitude grid avoids coplanar road overlaps and gaps on slopes.
function laneCount(l) {
  return Math.max(
    1,
    Math.min(6, parseInt(l[9]?.lanes) || (l[5] >= 12.8 ? 4 : 2)),
  );
}
function ground(map, x, z, r, low, walls, trees, lamps) {
  // One static light mask per neighbourhood. Red stores occlusion, green stores lamp pools.
  const size = map.eco ? 512 : low ? 1024 : 1536;
  const shade = paint(size, size, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, size, size);
    const k = size / (2 * r);
    c.setTransform(k, 0, 0, k, size / 2 - x * k, size / 2 - z * k);
    const spot = (u, v, r, color) => {
      const g = c.createRadialGradient(u, v, 0, u, v, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(u - r, v - r, 2 * r, 2 * r);
    };
    c.lineJoin = "round";
    for (const [, , ring] of walls) {
      c.beginPath();
      for (const [a, b] of ring) c.lineTo(a, b);
      c.closePath();
      for (const w of [3.8, 2.2, 0.9]) {
        c.lineWidth = w;
        c.strokeStyle = "rgba(255,0,0,.21)";
        c.stroke();
      }
    }
    for (const [a, b, s] of trees) {
      spot(a, b, 1.9 * s, "#ff0000");
      stroke(c, [a, b, a + 3.7 * s, b - 2.7 * s], 0.29 * s, "#770000");
      const u = a + 3.7 * s,
        v = b - 2.7 * s;
      spot(u, v, 4.5 * s, "#9c0000");
      c.fillStyle = "rgba(255,0,0,.34)";
      for (let i = 0; i < 96; i++) {
        const t = hash(a, i) * 6.283,
          d = Math.sqrt(hash(i, b)) * 3.5 * s;
        c.beginPath();
        c.arc(
          u + d * Math.cos(t),
          v + d * Math.sin(t),
          (0.12 + 0.53 * hash(a + b, i)) * s,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
    // Contact darkening remains when mobile shadow maps are disabled.
    spot(8, -17, 14, "#ff0000");
    spot(116, 28, 14, "#ed0000");
    stroke(c, [143, 136, 166, 133.5], 6, "#610000");
    for (let i = 0; i < 10; i++) {
      const a = -16 + (i % 5) * 4.52,
        b = i < 5 ? 30.22 : 37.78;
      spot(a, b, 4, "#e40000");
    }
    c.globalCompositeOperation = "lighter";
    // Blue stores diffuse tyre wear and narrow shoulder seams. Match the markings below.
    if (!map.eco) {
      for (const l of map.lines) {
        if (l[4] !== "road" || l[5] < 5.6) continue;
        const lanes = laneCount(l),
          angle = Math.atan2(l[3] - l[1], l[2] - l[0]);
        const stripe = (offset, width, color) => {
          c.save();
          c.translate(-Math.sin(angle) * offset, Math.cos(angle) * offset);
          stroke(c, l, width, color);
          c.restore();
        };
        for (const sign of [-1, 1]) {
          stripe(sign * (l[5] / 2 - 0.19), 0.49, "#00009a");
          for (let i = 0; i < lanes; i++) {
            const track =
              ((i + 0.5 - lanes * 0.5) * (l[5] - 0.42)) / lanes + sign * 0.71;
            stripe(track, 0.7, "#00002c");
            stripe(track, 0.33, "#000057");
          }
        }
      }
    }
    for (const p of lamps) spot(p.x, p.z, 7.7, "#00ff00");
  });
  shade.colorSpace = T.NoColorSpace;
  const pixels = map.eco ? 1536 : low ? 2048 : 3072;
  const mask = paint(pixels, pixels, (c) => {
    const k = pixels / (r * 2);
    c.setTransform(k, 0, 0, k, pixels / 2 - x * k, pixels / 2 - z * k);
    c.fillStyle = "#000";
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
    for (const [id, type, ring] of map.areas) {
      const fill = riceField(id)
        ? "#007500"
        : {
            water: "#0000ff",
            reservoir: "#0000ff",
            farmland: "#004100",
            orchard: "#005500",
            meadow: "#003200",
            forest: "#001500",
            wood: "#001500",
            scrub: "#002500",
            bare_rock: "#ff3900",
            swimming_pool: "#0000ff",
            grassland: "#003100",
            grass: "#003100",
            park: "#003300",
            parking: "#888",
            pitch: "#003300",
            industrial: "#515151",
          }[type];
      if (!fill) continue;
      c.beginPath();
      for (const [a, b] of ring) c.lineTo(a, b);
      c.fillStyle = fill;
      c.fill();
    }
    c.lineCap = "round";
    for (const l of map.lines)
      if (l[4] === "water") stroke(c, l, l[5], "#0000ff");
    // The square's tiled forecourt and path are painted before the roads.
    c.fillStyle = "#ffff00";
    c.beginPath();
    for (const [a, b] of [
      [143.5, 105],
      [163.8, 106],
      [176, 137],
      [140.9, 140.6],
    ])
      c.lineTo(a, b);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = "#ff0100";
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 9; j++) {
        const X = 141 + 4 * i + 0.4 * j,
          Z = 105 + j * 4 - 0.4 * i;
        c.beginPath();
        c.moveTo(X - 0.45, Z);
        c.lineTo(X, Z + 0.45);
        c.lineTo(X + 0.45, Z);
        c.lineTo(X, Z - 0.45);
        c.fill();
      }
    c.restore();
    stroke(c, [16481.68, 33834.2, 16481.68, 33834.3], 22, "#ffff00");
    stroke(c, [7240, 11294, 7240, 11319], 40, "#ff7700");
    stroke(c, [15872, 29901, 15868, 29917], 35, "#ff7700");
    stroke(c, [8, -17, 8, -17.2], 20, "#ffff00");
    stroke(c, [116, 28, 116, 28.2], 22, "#ffff00");
    // Draw narrower ways first. End markings at junctions, not through other lanes.
    // Aprons connect street-facing doors to the mapped pavement.
    for (const quad of map.aprons) {
      c.beginPath();
      for (const p of quad) c.lineTo(p[0], p[2]);
      c.fillStyle = "#ff7700";
      c.fill();
    }
    const roads = map.lines
      .filter((l) => l[4] === "road")
      .sort((a, b) => a[5] - b[5]);
    const nodes = new Map();
    for (const l of roads) {
      for (const i of [0, 2]) {
        const key = l[i] + "," + l[i + 1];
        const node = nodes.get(key) || { degree: 0, width: 0 };
        node.degree++;
        node.width = Math.max(node.width, l[5]);
        nodes.set(key, node);
      }
      if (l[5] < 2.4) continue;
      const walk = l[9]?.sidewalk;
      for (const side of [-1, 1]) {
        const dir = side === 1 ? "left" : "right";
        if (
          ["no", "none", "separate", side === 1 ? "right" : "left"].includes(
            walk,
          ) ||
          l[9]?.["sidewalk:" + dir] === "no"
        )
          continue;
        const w =
          l[6] === "Jalan Pemuda" &&
          Math.abs(l[0] - 185) < 80 &&
          Math.abs(l[1] - 160) < 100
            ? 5.25
            : heritage(l)
              ? 4.1
              : l[6]?.includes("Alun Alun")
                ? 3.7
                : walk || l[9]?.["sidewalk:" + dir] === "yes"
                  ? 1.88
                  : l[5] >= 6
                    ? 1.55
                    : 0.3;
        const a = Math.atan2(l[3] - l[1], l[2] - l[0]);
        const shift = (l[5] / 2 + w / 2) * side;
        c.save();
        c.translate(-Math.sin(a) * shift, Math.cos(a) * shift);
        stroke(c, l, w + 0.16, "#ffff00");
        c.restore();
      }
    }
    for (const chain of roadChains(roads)) {
      const l=chain.line;
      const type = l[8];
      const color = /concrete|cement/.test(type)
        ? "#ff7600"
        : /dirt|earth|gravel|unpaved|ground|sand/.test(type)
          ? "#ff3200"
          : /paving|sett|brick/.test(type) || (l[5] <= 2 && !type)
            ? "#ffff00"
            : "#ff0000";
      c.beginPath(); for(const [u,v] of chain.points)c.lineTo(u,v);
      c.lineWidth=l[5];c.strokeStyle=color;c.lineJoin="round";c.lineCap="round";c.setLineDash([]);c.stroke();
    }
    c.lineCap = "butt";
    for (const l of roads) {
      const attr = l[9] || {};
      if (l[5] < 5.6 || attr.lane_markings === "no") continue;
      const len = distance(l[0], l[1], l[2], l[3]);
      const nx = (l[2] - l[0]) / len,
        nz = (l[3] - l[1]) / len;
      function trim(i) {
        const node = nodes.get(l[i] + "," + l[i + 1]);
        return node.degree >= 3 ? node.width * 0.5 + 0.4 : 0;
      }
      const start = trim(0),
        end = trim(2);
      if (len <= start + end) continue;
      const line = [
        l[0] + nx * start,
        l[1] + nz * start,
        l[2] - nx * end,
        l[3] - nz * end,
      ];
      const lanes = laneCount(l);
      for (let i = 0; i <= lanes; i++) {
        const edge = i === 0 || i === lanes;
        const shift = (l[5] - 0.42) * (i / lanes - 0.5);
        c.save();
        c.translate(-nz * shift, nx * shift);
        const center =
          !edge && i * 2 === lanes && !["yes", "1", "-1"].includes(attr.oneway);
        const national =
          center && ["primary", "trunk"].includes(l[7]) && !!attr.ref;
        stroke(
          c,
          line,
          edge ? 0.145 : 0.17,
          national ? "#ffffa8" : "#ffffff",
          edge || (center && lanes >= 4) ? [] : [3, 4],
        );
        c.restore();
      }
      if (attr.oneway && attr.oneway !== "no" && len > start + end + 19) {
        c.save();
        c.translate((l[0] + l[2]) / 2, (l[1] + l[3]) / 2);
        c.rotate(Math.atan2(nz, nx) + (attr.oneway === "-1" ? Math.PI : 0));
        c.fillStyle = "#fff";
        for (let i = 0; i < lanes; i++) {
          const y = ((i + 0.5 - lanes * 0.5) * l[5]) / lanes;
          c.fillRect(-1.55, y - 0.11, 2.1, 0.22);
          c.beginPath();
          c.moveTo(0.3, y - 0.52);
          c.lineTo(1.55, y);
          c.lineTo(0.3, y + 0.52);
          c.fill();
        }
        c.restore();
      }
    }
    for (const l of map.lines)
      if (l[4] === "rail") {
        stroke(c, l, 2, "#850000");
        stroke(c, l, 2, "#888888", [0.23, 0.53]);
      }
    for (const [a, b, type] of map.objects)
      if (type === "crossing") {
        const hit = nearest(a, b, roads, (l) => l[5] > 3);
        if (hit && hit.d < 6) {
          c.save();
          c.translate(a, b);
          c.rotate(hit.angle);
          c.fillStyle = "#fff";
          for (let j = -hit.line[5] / 2 + 0.4; j < hit.line[5] / 2; j += 0.7)
            c.fillRect(j, -1.55, 0.36, 3.1);
          c.restore();
        }
      }
    if (map.site) {
      c.fillStyle = "#003100";
      c.fillRect(BX - 72, BZ - 72, 144, 144);
      c.fillStyle = "#ffff00";
      c.fillRect(BX - 62, BZ - 62, 124, 124);
      c.fillRect(BX - 2.6, BZ - 96, 5.2, 192);
      c.fillRect(BX - 96, BZ - 2.6, 192, 5.2);
    }
  });
  mask.colorSpace = T.NoColorSpace;
  mask.anisotropy = map.eco ? 2 : low ? 4 : 8;
  // Two-metre aligned terrain mesh: the exact same graded height drives feet, props and cars.
  const geo = new T.PlaneGeometry(2 * r, 2 * r, r, r).rotateX(
    -Math.PI / 2,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, map.height(x + pos.getX(i), z + pos.getZ(i)));
  geo.computeVertexNormals();
  const mat = new T.MeshPhongMaterial({ map:mask, normalMap:surfaceTexture("road").normal, normalScale:new T.Vector2(.36,.36), shininess:9, specular:0x101211 });
  mat.userData.shade = shade;
  mat.onBeforeCompile = (s) => {
    s.uniforms.shadeTex = { value: shade };
    s.uniforms.terrainWet = wet;
    s.uniforms.pRoad = { value: surfaceTexture("road").albedo };
    s.uniforms.pGrass = { value: surfaceTexture("grass").albedo };
    s.uniforms.pTile = { value: surfaceTexture("tile").albedo };
    s.uniforms.pWater = { value: surfaceTexture("water").albedo };
    s.uniforms.nRoad = { value: surfaceTexture("road").normal };
    s.uniforms.nGrass = { value: surfaceTexture("grass").normal };
    s.uniforms.nTile = { value: surfaceTexture("tile").normal };
    s.uniforms.origin = { value: new T.Vector2(x, z) };
    for (const k of ["road", "grass", "tile"])
      s.uniforms[k + "Tex"] = { value: material(k).map };
    s.vertexShader =
      "varying vec2 field;uniform vec2 origin;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfield=position.xz+origin;",
      );
    s.fragmentShader =
      "varying vec2 field;uniform sampler2D roadTex,grassTex,tileTex,shadeTex,pRoad,pGrass,pTile,pWater,nRoad,nGrass,nTile;uniform float terrainWet;\n" +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
 vec3 m=texture2D(map,vMapUv).rgb;
 vec3 lawn=texture2D(grassTex,field/5.).rgb*vec3(1.15,1.36,.83)*(1.+m.g);
 // Crop rows and raised earth edges use the same projected coordinates across streams.
 vec2 row=mat2(.96,-.28,.28,.96)*field;
 float mx=fract(row.x/21.0),my=fract(row.y/12.);
 float margin=smoothstep(.94-max(.005,fwidth(row.x/21.0)),.94,mx)+smoothstep(.93-max(.005,fwidth(row.y/12.)),.93,my);
 float crops=.8+.2*sin(row.x*7.)*(1.-smoothstep(.3,2.8,fwidth(row.x*7.)));
 lawn=mix(lawn,mix(lawn*vec3(1.16,1.42,.68)*crops,lawn*vec3(.82,.71,.55),min(1.,margin)),(1.-smoothstep(.002,.012,abs(m.g-.255)))*(1.-m.r));
 float riceMask=(1.-smoothstep(.006,.026,abs(m.g-.459)))*(1.-m.r);
 vec2 bed=abs(fract((row+.5)/vec2(21.,12.))-.5);
 float edge=smoothstep(.455,.49,max(bed.x,bed.y));
 float phase=14.*row.x+sin(row.y*1.1)*.68;
 float tufts=.5+.5*cos(phase)*(1.-smoothstep(.35,2.9,fwidth(phase)));
 float tint=.5+.5*sin(floor(row.x/21.)*3.+floor(row.y/12.)*12.);
 vec3 mud=mix(vec3(.135,.21,.138),vec3(.38,.42,.32),tufts);
 vec3 rice=mix(mud,mix(vec3(.23,.36,.047),vec3(.43,.44,.061),tint),.52+.35*tufts)+.19*lawn;
 lawn=mix(lawn,mix(rice,vec3(.162,.106,.031)+lawn*.27,edge),riceMask);
 vec3 lightMask=texture2D(shadeTex,vMapUv).rgb;
 vec3 tarmac=texture2D(roadTex,field/5.6).rgb;
 vec3 aggregate=texture2D(roadTex,mat2(.72,-.69,.69,.72)*field/2.2).rgb;
 tarmac=(tarmac*.74+aggregate*.26)*vec3(.81,.85,.91)*(1.-.44*lightMask.b);

 vec3 pavement=texture2D(tileTex,field/3.).rgb*vec3(1.54,1.44,1.32);
 float rough=texture2D(roadTex,field/17.).r;
 vec3 concrete=vec3(.84,.81,.77)*(.19+tarmac.r*.5+rough*.35);
 vec3 gravel=vec3(.9,.57,.32)*(.16+tarmac.r+rough*.21);
 vec3 roadBed=mix(tarmac,gravel,smoothstep(.08,.18,m.g));
 roadBed=mix(roadBed,concrete,smoothstep(.26,.4,m.g));
 vec3 surface=mix(lawn,mix(roadBed,pavement,smoothstep(.65,.92,m.g)),m.r);
 float ripplePhase=field.y*24.+rough*120.+field.x*3.;
 float ripples=sin(ripplePhase)*.024*(1.-smoothstep(.3,2.8,fwidth(ripplePhase)));
 vec3 water=vec3(.04,.126,.132)+vec3(.49,.54,.58)*(rough*.43+ripples+pow(clamp(tarmac.r*2.8,0.,1.),3.)*.38);
 surface=mix(surface,mix(water,vec3(.61,.59,.51),m.r),smoothstep(.13,.79,m.b));
 // Scuffed paint follows the underlying aggregate, with ochre centre lines on numbered roads.
 float marking=smoothstep(.65,.99,m.g)*smoothstep(.49,.67,m.b)*m.r;
 surface=mix(surface,mix(vec3(.95,.55,.075),vec3(.83,.81,.72),smoothstep(.72,.94,m.b))*(.58+.42*smoothstep(.015,.175,aggregate.r)),marking);

 float stain=texture2D(pRoad,field*.035).r;
 surface*=mix(vec3(1.),vec3(.76,.71,.61),smoothstep(.56,.78,stain)*(.15+.14*(1.-m.r)));
 float pDetail=mix(texture2D(pGrass,field*.65).r,mix(texture2D(pRoad,field*.45).r,texture2D(pTile,field*.85).r,smoothstep(.65,.92,m.g)),m.r);
 pDetail=mix(pDetail,texture2D(pWater,field*.52).r,smoothstep(.13,.79,m.b));
 diffuseColor.rgb=surface*mix(vec3(1.),vec3(.24,.29,.37),lightMask.r*(1.-terrainWet*.58))*(1.+(pDetail-.5)*.68);
 `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
 vec3 mapN=mix(texture2D(nGrass,field*.65).xyz,mix(texture2D(nRoad,field*.45).xyz,texture2D(nTile,field*.85).xyz,smoothstep(.65,.92,m.g)),m.r)*2.-1.;
 mapN.xy*=normalScale*(1.-smoothstep(.18,.8,m.b)*.8);
 normal=normalize(getTangentFrame(-vViewPosition,normal,field)*mapN);
 `)
        .replace(
          "#include <opaque_fragment>",
          `
 float detail=texture2D(roadTex,field/28.).r;
 float band=smoothstep(.15,.75,abs(dot(normal,normalize(vViewPosition))));
 outgoingLight*=1.-.21*m.r*(1.-m.g)*smoothstep(.12,.44,detail);
 outgoingLight+=vec3(.48,.62,.77)*(1.-band)*(1.-edge)*riceMask*.17*tufts;
 float streak=.3+.7*smoothstep(.05,.28,tarmac.r);
 outgoingLight+=terrainWet*lightMask.g*lightMask.g*vec3(.48,.226,.075)*streak;
 float shimmerPhase=field.y*25.+field.x*19.;
 float shimmer=sin(shimmerPhase)*.012*(1.-smoothstep(.3,2.8,fwidth(shimmerPhase)))+.016;
 outgoingLight+=terrainWet*m.r*(1.-m.g)*vec3(.56,.9,1.4)*(shimmer+tarmac.r*.24);
 #include <opaque_fragment>`,
        );
  };
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(x, 0, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
// Batch thousands of facade panels into one vertex buffer per material.
class Batch {
  constructor() {
    this.p = [];
    this.uv = [];
    this.colors = [];
    this.indices = [];
  }
  quad(a, b, c, d, color, uv = [0, 0, 1, 1]) {
    const i = this.p.length / 3;
    this.p.push(...a, ...b, ...c, ...d);
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    const [u, v, U, V] = uv;
    this.uv.push(u, v, U, v, U, V, u, V);
    for (const k of [0.64, 0.64, 1, 1])
      this.colors.push(color.r * k, color.g * k, color.b * k);
  }
  finish(root, mat) {
    if (!this.p.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat);
    m.receiveShadow = m.castShadow = true;
    root.add(m);
  }
}
const white = new T.Color(0xffffff);
// A single warm window material toggles with the street lights.
// Use the existing sky texture for a view-dependent reflection without a second scene pass.
const glazing = new T.MeshPhongMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  shininess: 45,
});
glazing.onBeforeCompile = (shader) => {
  shader.uniforms.skyDome = { value: sky };
  shader.uniforms.dusk = wet;
  shader.fragmentShader =
    "uniform sampler2D skyDome; uniform float dusk;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 vec2 at=vec2(atan(dir.z,dir.x)*0.15915+.5,.55+abs(dir.y)*.25);
 vec3 reflection=texture2D(skyDome,at).rgb;
 outgoingLight+=reflection*(1.-dusk)*(.14+.24*abs(dir.y));
 #include <opaque_fragment>`,
    );
};
const litPane = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
litPane.onBeforeCompile = (shader) => {
  shader.uniforms.afterDark = wet;
  shader.fragmentShader =
    "uniform float afterDark;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=afterDark*vec3(.56,.279,.082);\n#include <opaque_fragment>",
    );
};
const finishes = [
  0xe6d7b9, 0xc5c3a4, 0xd3c8b3, 0xf0e7d2, 0xafc2b5, 0xe1d2ae, 0xabbac2,
  0xefd4b0,
];
function buildings(map, root, x, z, r, low) {
  const facades = new Batch(),
    roofs = new Batch(),
    backs = new Batch(),
    frames = new Batch(),
    stone = new Batch(),
    glass = new Batch(),
    litWindows = new Batch(),
    planks = new Batch();
  const rows = group(root);
  const walls = [],
    signs = [];
  const roads = map.lines.filter((l) => l[4] === "road" && l[5] >= 1.5);
  const shops = map.spots.filter((p) => p.contoh);
  const entrances = map.objects.filter((p) => p[2] === "entrance");
  const tint = (c, n = 1) => new T.Color(c).multiplyScalar(n);
  for (const [
    recordedHeight,
    kind,
    name,
    ring,
    attrs = {},
    id,
  ] of map.buildings) {
    if (ring.length < 3) continue;
    const store = storefronts.get(id);
    const kauman = id === 530271353;
    const mall = attrs.shop === "mall";
    const station =
      attrs.amenity === "bus_station" ||
      (name === "Terminal" &&
        Math.hypot(ring[0][0] - 7247, ring[0][1] - 11304) < 190);
    const market = attrs.amenity === "marketplace";
    const isShop =
      station ||
      market ||
      ["restaurant", "cafe", "fast_food", "bank", "pharmacy"].includes(
        attrs.amenity,
      ) ||
      /^(toko |warung |bakmi |rumah makan |batik |apotek |kios |optik )/i.test(
        name || "",
      );
    const h =
      id === 170846771
        ? 7.5
        : market && recordedHeight === 3.3
          ? 5.4
          : store
            ? 7.2 + (id % 3) * 0.32
            : kauman
              ? 6.4
              : mall && recordedHeight === 3.3 && !attrs["building:levels"]
                ? id === 702065456
                  ? 17
                  : 12.5
                : recordedHeight;
    let mx = 0,
      mz = 0,
      min = Infinity,
      max = -Infinity;
    for (const [u, v] of ring) {
      mx += u;
      mz += v;
      const y = map.height(u, v);
      min = Math.min(min, y);
      max = Math.max(max, y);
    }
    mx /= ring.length;
    mz /= ring.length;
    const radius =
      Math.max(...ring.map(([u, v]) => distance(mx, mz, u, v))) + 1;
    const d = distance(mx, mz, x, z) - radius;
    if (d > r + 10) continue;
    walls.push([mx, mz, ring, radius]);
    if (id === shrineId || id === gateId) continue;
    const seed = hash(id || mx, mz),
      close = d < (low ? 49 : 83);
    const shop =
      close &&
      shops.find(
        (p) =>
          Math.abs(p.x - mx) < radius &&
          Math.abs(p.z - mz) < radius &&
          contains(p.x, p.z, ring),
      );
    const business = !!(
      store ||
      isShop ||
      shop ||
      attrs.shop ||
      [
        "retail",
        "commercial",
        "shop",
        "kiosk",
        "supermarket",
        "marketplace",
      ].includes(kind)
    );
    const levels = Math.min(
      12,
      Math.max(1, parseInt(attrs["building:levels"]) || Math.round(h / 3.6)),
    );
    const top = max + h,
      base = min - 0.24;
    const color = tint(
      [170846771, 121520353].includes(id)
        ? 0xebe4cd
        : attrs["building:colour"] ||
            finishes[Math.floor(seed * finishes.length)],
      1.34,
    );
    const metal = /metal|seng|asbes/i.test(attrs["roof:material"] || "");
    const timber = /wood|kayu|bamboo/i.test(attrs["building:material"] || "");
    const roofColor = tint(
      attrs["roof:colour"] ||
        (metal
          ? 0xa0a8a5
          : [0xc2815f, 0xad6647, 0xb16c53, 0x865345, 0x985d44][
              Math.floor(seed * 5)
            ]),
      1.67,
    );
    const way = (close || (business && d < 104)) && nearest(mx, mz, roads);
    const door =
      close &&
      entrances.find(
        ([a, b]) =>
          Math.hypot(a - mx, b - mz) < radius &&
          ring.some(([u, v]) => u === a && v === b),
      );
    const target =
      id === 189847426
        ? [7240, 11303]
        : id === 121297861
          ? [15865, 29916]
          : id === 619127064
            ? [11769, 18763]
            : id === 1092499643
              ? [15813, 26924]
              : id === 608602428
                ? [15703.14, 30522.62]
                : id === 702065456
                  ? [681, 2973]
                  : id === 366902112
                    ? [7186, 11362]
                    : door || (way ? [way.x, way.z] : [x, z]);
    const signed =
      T.ShapeUtils.area(ring.map((a) => new T.Vector2(...a))) > 0 ? 1 : -1;
    const edges = ring.map(([a, b], i) => {
      const [u, v] = ring[(i + 1) % ring.length],
        len = Math.max(0.001, distance(a, b, u, v));
      const dx = (u - a) / len,
        dz = (v - b) / len,
        nx = dz * signed,
        nz = -dx * signed;
      const p = (w, y, out = 0) => [
        a + dx * w + nx * out,
        y,
        b + dz * w + nz * out,
      ];
      const dot = (target[0] - a) * nx + (target[1] - b) * nz;
      const w = T.MathUtils.clamp(
        (target[0] - a) * dx + (target[1] - b) * dz,
        0,
        len,
      );
      const score =
        distance(a + dx * w, b + dz * w, ...target) +
        (dot < -0.01 ? 500 : 0) +
        (len < 2 ? 20 : 0);
      return { len, dx, dz, p, score };
    });
    const front = edges.reduce((a, b) => (a.score < b.score ? a : b));
    const longest = edges.reduce((a, b) => (a.len > b.len ? a : b));
    const rect =
      edges.length === 4 &&
      edges.every(
        (e, i) =>
          Math.abs(
            e.dx * edges[(i + 1) % 4].dx + e.dz * edges[(i + 1) % 4].dz,
          ) < 0.28,
      );
    const across = attrs["roof:orientation"] === "across";
    const short = Math.min(...edges.map((e) => e.len));
    const shape =
      id === 170846771
        ? "gabled"
        : store
          ? "flat"
          : attrs["roof:shape"] ||
            (h >= 10 || (business && seed < 0.44) ? "flat" : "hipped");
    const pitched =
      shape !== "flat" &&
      (rect || (ring.length <= 6 && contains(mx, mz, ring)));
    const peak =
      top +
      Math.min(
        9,
        parseFloat(attrs["roof:height"]) ||
          T.MathUtils.clamp(short * 0.28, 1.05, 3.4),
      );
    const ridge =
      shape === "gabled"
        ? longest.len / 2
        : shape === "pyramidal"
          ? 0
          : Math.max(0, (longest.len - short) * 0.5);
    const rx = across ? -longest.dz : longest.dx,
      rz = across ? longest.dx : longest.dz;
    const crest = ([u, v]) => {
      const k = rect
        ? Math.sign((u - mx) * rx + (v - mz) * rz) *
          Math.min(ridge, across ? short * 0.46 : Infinity)
        : 0;
      return [mx + rx * k, peak, mz + rz * k];
    };
    if (kauman) {
      // Stepped Javanese roof, oriented to the recorded prayer hall footprint.
      const xy = (a, b, y) => [
        -73.5 + 0.91 * a - 0.414 * b,
        y,
        14.5 + 0.414 * a + 0.91 * b,
      ];
      for (const [r, u, y, h] of [
        [19.5, 10.5, 0, 4.5],
        [12.7, 5.4, 5.5, 3.86],
        [7.4, 0.22, 10.4, 5.14],
      ]) {
        for (let j = 0; j < 4; j++) {
          const side = (t, k, v) => {
            const a = [t, k, -t, -k];
            return xy(a[j], a[(j + 1) % 4], top + v);
          };
          roofs.quad(
            side(-r, r, y),
            side(r, r, y),
            side(u, u, y + h),
            side(-u, u, y + h),
            tint(0x659878, 1.85),
            [0, 0, r * 0.48, h * 0.42],
          );
          frames.quad(
            side(-r, r, y - 0.25),
            side(r, r, y - 0.25),
            side(r, r, y),
            side(-r, r, y),
            tint(0xd2b475),
          );
          frames.quad(
            side(-u, u, y + h - 0.3),
            side(u, u, y + h - 0.3),
            side(u, u, y + h + 1.35),
            side(-u, u, y + h + 1.35),
            tint(0xf5e7ca),
          );
          for (let i = 0; i < Math.floor(u); i++) {
            const a = -u + 0.42 + 2 * i;
            frames.quad(
              side(a, u + 0.04, y + h + 0.1),
              side(a + 1.26, u + 0.04, y + h + 0.1),
              side(a + 1.26, u + 0.04, y + h + 0.78),
              side(a, u + 0.04, y + h + 0.78),
              tint(0x284c42),
            );
          }
        }
      }
    }
    for (const edge of edges) {
      const { len, p } = edge;
      if (len < 0.05) continue;
      const primary = !store && edge === front;
      const [middleX, , middleZ] = p(len / 2, 0);
      const detailed =
        close &&
        len > 1.6 &&
        distance(middleX, middleZ, x, z) < (low ? 58 : 100);
      const face = (batch, left, right, y, Y, out, col, uv) =>
        batch.quad(
          p(left, y, out),
          p(right, y, out),
          p(right, Y, out),
          p(left, Y, out),
          col,
          uv,
        );
      const strip = (left, right, y, Y, out, depth, col) => {
        face(frames, left, right, y, Y, out, col);
        frames.quad(
          p(left, Y, out),
          p(right, Y, out),
          p(right, Y, out - depth),
          p(left, Y, out - depth),
          col,
        );
        frames.quad(
          p(left, y, out - depth),
          p(right, y, out - depth),
          p(right, y, out),
          p(left, y, out),
          col,
        );
        for (const u of [left, right])
          frames.quad(
            p(u, y, out - depth),
            p(u, y, out),
            p(u, Y, out),
            p(u, Y, out - depth),
            col,
          );
      };
      if (store && edge === edges[store[0]]) {
        map.aprons.push([p(0, 0), p(len, 0), p(len, 0, 4.7), p(0, 0, 4.7)]);
        shopFront(
          rows,
          edge,
          store[1],
          map.height(middleX, middleZ),
          top,
          close,
        );
        continue;
      }
      if (kauman) {
        const ivory = tint(0xfff3d3),
          green = tint(0x306653),
          gold = tint(0xd4b265);
        face(frames, 0, len, base, top, 0.005, ivory);
        strip(0, len, top - 0.74, top, 1, 1.06, green);
        strip(0, len, top - 0.35, top - 0.22, 1.04, 0.09, gold);
        const count = Math.round(len / 4.2),
          w = len / count;
        for (let j = 0; j < count; j++) {
          const a = j * w,
            b = (j + 1) * w,
            m = (a + b) / 2;
          const [ex, , ez] = p(m, 0);
          const y = map.height(ex, ez) - 0.11;
          const high = top - 2.47;
          face(frames, a + 0.14, b - 0.14, y, high, 0.016, tint(0x234037));
          face(
            planks,
            a + 0.47,
            b - 0.47,
            y,
            y + 2.66,
            0.052,
            tint(0x97613b, 1.8),
          );
          for (let k = 0; k < 12; k++) {
            const point = (i) =>
              p(
                m + Math.cos((Math.PI * i) / 12) * (w / 2 - 0.14),
                high + 1.41 * Math.sin((Math.PI * i) / 12),
                0.022,
              );
            const A = point(k),
              B = point(k + 1);
            frames.quad(A, B, p(m, high, 0.022), p(m, high, 0.022), green);
            frames.quad(
              A,
              B,
              [B[0], B[1] + 0.12, B[2]],
              [A[0], A[1] + 0.12, A[2]],
              gold,
            );
          }
          strip(a - 0.18, a + 0.18, y - 0.1, top - 0.6, 0.84, 0.55, ivory);
          strip(a - 0.27, a + 0.27, y - 0.1, y + 0.8, 0.94, 0.76, green);
          strip(a - 0.3, a + 0.3, high, high + 0.32, 0.98, 0.81, gold);
          const [u, , v] = p(a, 0, 0.58);
          map.solids.post(u, v, 0.25);
        }
        continue;
      }
      if (mall && len > 1) {
        const floorY = map.height(middleX, middleZ) - 0.22;
        const accent = tint(
            id === 702065456
              ? 0x97432e
              : id === 1092499643
                ? 0xa37d48
                : id === 608602428
                  ? 0x694439
                  : 0x254862,
          ),
          dark = tint(0x21343c),
          ivory = tint(0xe5ddc8);
        const fl = Math.max(2, Math.round(h / 4.2)),
          span = (top - floorY - 1.8) / fl;
        const count = Math.ceil(len / (d < 72 ? 2.4 : 5)),
          module = len / count;
        face(frames, 0, len, base, top, 0.001, dark);
        for (let j = 0; j < fl; j++) {
          const y = floorY + span * j;
          for (let i = 0; i < count; i++) {
            const a = i * module,
              b = a + module;
            const col = tint(
              [0x3d626b, 0x567784, 0x365564, 0x526f75, 0x63868a][(i + j) % 5],
              1.1,
            );
            face(
              (i + 2 * j) % 9 === 0 ? litWindows : glass,
              a + 0.05,
              b - 0.05,
              y + 0.14,
              y + span - 0.25,
              0.045,
              col,
            );
            face(
              frames,
              a,
              b,
              y + span * 0.65,
              y + span * 0.65 + 0.067,
              0.08,
              dark,
            );
            face(frames, a, b, y + span - 0.38, y + span, 0.12, ivory);
          }
          strip(0, len, y + span - 0.25, y + span, 0.35, 0.4, ivory);
        }
        for (let i = 0; i <= count; i++) {
          const u = module * i;
          if (i % 4 === 0)
            strip(u - 0.24, u + 0.24, base, top, 0.44, 0.48, ivory);
          else face(frames, u - 0.04, u + 0.04, base, top, 0.09, dark);
        }
        strip(0, len, top - 1.84, top, 0.61, 0.7, accent);
        strip(0, len, top - 0.17, top + 0.12, 0.76, 0.8, ivory);
        if (
          len >= 16 &&
          d < 115 &&
          (id === 702065456
            ? middleX < 713 && middleZ > 2956 && middleZ < 2995
            : id === 366902112
              ? middleZ < 11387
              : primary)
        ) {
          const mid = id === 366902112 ? 8 : len / 2;
          if (id === 608602428 || id === 1092499643) {
            // Deep piers across the street-facing mall elevation.
            const count = Math.ceil(len / 6.3);
            for (let j = 0; j <= count; j++) {
              const c = (j * len) / count;
              strip(c - 0.51, c + 0.51, floorY, top - 0.1, 0.69, 0.86, ivory);
              strip(
                c - 0.67,
                c + 0.67,
                floorY,
                floorY + 1.12,
                0.84,
                0.91,
                accent,
              );
              strip(
                c - 0.77,
                c + 0.77,
                top - 2.46,
                top - 1.9,
                0.86,
                0.92,
                ivory,
              );
              if (id === 608602428)
                for (const a of [-0.28, 0, 0.28])
                  face(
                    frames,
                    c + a - 0.036,
                    c + a + 0.036,
                    floorY + 1.12,
                    top - 2.46,
                    0.701,
                    accent,
                  );
            }
          }
          map.aprons.push([p(0, 0), p(len, 0), p(len, 0, 16), p(0, 0, 16)]);
          for (const side of [-1, 1]) {
            const c = mid + side * 7;
            strip(
              c - 0.78,
              c + 0.78,
              floorY - 0.18,
              floorY + 0.68,
              4.12,
              1.22,
              ivory,
            );
            strip(
              c - 0.86,
              c + 0.86,
              floorY + 0.61,
              floorY + 0.76,
              4.2,
              1.4,
              dark,
            );
            const [px, , pz] = p(c, 0, 3.47);
            map.solids.post(px, pz, 0.9);
            for (let j = 0; j < 9; j++) {
              const u = c - 0.63 + j * 0.15;
              strip(
                u - 0.082,
                u + 0.082,
                floorY + 0.72,
                floorY + 1.04 + hash(c, j) * 0.49,
                3.83,
                0.7,
                tint(j % 2 ? 0x577447 : 0x375043),
              );
            }
          }
          for (let k = -1; k <= 1; k++) {
            const left = mid + k * 2.35 - 1.12,
              right = left + 2.24;
            face(glass, left, right, base, floorY + 3.3, 0.51, dark);
            for (const u of [left, left + 1.12, right])
              strip(u - 0.04, u + 0.04, base, floorY + 3.3, 0.6, 0.12, ivory);
            face(
              frames,
              left,
              right,
              floorY + 1.42,
              floorY + 1.54,
              0.62,
              ivory,
            );
          }
          strip(
            mid - 6.6,
            mid + 6.6,
            floorY + 3.57,
            floorY + 3.97,
            3.33,
            3.38,
            dark,
          );
          strip(
            mid - 6.6,
            mid + 6.6,
            floorY + 3.75,
            floorY + 3.96,
            3.35,
            0.1,
            ivory,
          );
          for (const u of [mid - 5.76, mid + 5.76]) {
            strip(u - 0.18, u + 0.18, base, floorY + 3.58, 3.12, 0.36, ivory);
            const [a, , b] = p(u, 0, 2.94);
            map.solids.post(a, b, 0.26);
          }
          const fascia = Math.min(top - 3, floorY + 7.3);
          strip(
            mid - 7,
            mid + 7,
            fascia - 0.52,
            fascia + 2.44,
            0.76,
            0.8,
            dark,
          );
          for (let k = 0; k < 5; k++)
            for (const s of [-1, 1]) {
              const u = mid + s * (7.21 + k * 0.36);
              if (u > 0.15 && u < len - 0.15)
                strip(
                  u - 0.112,
                  u + 0.112,
                  floorY + 4,
                  top - 0.55,
                  0.93,
                  0.62,
                  accent,
                );
            }
          signs.unshift({
            p,
            len,
            y: fascia,
            label: id === 702065456 ? "ARTOS  •  MAGELANG" : name || "PLAZA",
            id,
            shop,
            signed,
            mall: true,
            mid,
          });
        }
        continue;
      }
      const overhang = pitched ? 0.43 : 0.12;
      if (pitched) {
        const A = p(-overhang, top, overhang),
          B = p(len + overhang, top, overhang);
        const C = crest(B),
          D = crest(A);
        const end =
          shape === "gabled" && distance(C[0], C[2], D[0], D[2]) < 0.1;
        (end ? backs : metal ? stone : roofs).quad(
          A,
          B,
          C,
          D,
          end ? color : roofColor,
          [0, 0, (len + 0.8) / 3, Math.hypot(short * 0.5, peak - top) / 3],
        );
      }
      const n = Math.max(
        1,
        Math.min(12, Math.round(len / (business ? 4.5 : 3.25))),
      );
      const width = len / n;
      const step = (top - base) / levels;
      const plinth = tint([0x635c51, 0x74665d, 0x767873][id % 3] || 0x645f54);
      const trim = tint(
        [0x443225, 0x2c413c, 0x4f3b2e, 0x625648][Math.floor(seed * 4)],
      );
      const renderShop =
        business &&
        (primary || ((station || market) && len > 5)) &&
        len > 2.1 &&
        d < 104;
      if (detailed && primary && way) {
        const setback = Math.min(
          7,
          Math.max(0.28, front.score - way.line[5] * 0.5 + 0.3),
        );
        const l = renderShop ? 0 : width * Math.floor(seed * n),
          u = renderShop ? len : l + width;
        map.aprons.push([p(l, 0), p(u, 0), p(u, 0, setback), p(l, 0, setback)]);
        if (!renderShop && setback > 2.4) {
          for (const [start, end] of [
            [0, l - 0.14],
            [u + 0.14, len],
          ]) {
            if (end - start < 1) continue;
            const line = setback - 0.78;
            const A = p(start, 0, line),
              B = p(end, 0, line);
            if (
              [A, B, p((start + end) / 2, 0, line)].some(([x, , z]) => {
                const hit = nearest(x, z, roads, (l) => l[5] >= 3);
                return hit && hit.d < hit.line[5] * 0.5 + 0.5;
              })
            )
              continue;
            map.solids.line(A[0], A[2], B[0], B[2], 0.12);
            strip(start, end, base, base + 0.67, line, 0.17, plinth);
            strip(
              start,
              end,
              base + 0.64,
              base + 0.73,
              line + 0.02,
              0.22,
              color,
            );
            strip(start, end, base + 1.31, base + 1.36, line, 0.05, trim);
            const count = Math.min(38, Math.ceil((end - start) / 0.23));
            for (let n = 0; n <= count; n++) {
              const w = start + (n * (end - start)) / count,
                post = n % 10 === 0 || n === count;
              if (post)
                strip(
                  w - 0.09,
                  w + 0.09,
                  base,
                  base + 1.49,
                  line + 0.03,
                  0.24,
                  color,
                );
              else
                face(
                  frames,
                  w - 0.02,
                  w + 0.02,
                  base + 0.69,
                  base + 1.34,
                  line - 0.05,
                  trim,
                );
            }
          }
        }
      }
      if (kind !== "roof") {
        const aged = seed < 0.27 || attrs["building:material"] === "brick";
        (timber ? planks : aged ? backs : stone).quad(
          p(0, base),
          p(len, base),
          p(len, top),
          p(0, top),
          color,
          [seed, seed, seed + len / 5, seed + h / 5],
        );
      }
      // White masonry lintels and timber shutters around the Tugu intersection.
      if ((id === 170846771 || id === 121520353) && len > 3 && d < 92) {
        const stucco = tint(0xe9e1ca),
          sill = tint(0xbfb39d),
          wood = tint(0x493e35);
        for (let floor = 1; floor < levels; floor++) {
          const y = base + step * floor;
          strip(0, len, y - 0.25, y - 0.12, 0.28, 0.3, sill);
          strip(0, len, y - 0.12, y + 0.056, 0.39, 0.4, stucco);
          for (let q = 0; q < n; q++) {
            const mid = (q + 0.5) * width,
              w = Math.min(0.77, 0.34 * width);
            if (width < 2.25) continue;
            const stop = y + Math.min(2.63, step - 0.53);
            for (const side of [-1, 1]) {
              const u = mid + side * (w + 0.14);
              strip(
                u - 0.095,
                u + 0.095,
                y + 0.97,
                stop + 0.16,
                0.172,
                0.18,
                stucco,
              );
              if (id === 170846771) {
                const x = mid + side * (w + 0.39);
                strip(x - 0.15, x + 0.15, y + 1, stop, 0.151, 0.17, wood);
                for (let j = 0; j < 10; j++)
                  face(
                    frames,
                    x - 0.141,
                    x + 0.141,
                    y + 1.06 + j * 0.141,
                    y + 1.1 + j * 0.141,
                    0.17,
                    tint(0x786855),
                  );
              }
            }
            strip(
              mid - w - 0.2,
              mid + w + 0.2,
              stop + 0.11,
              stop + 0.22,
              0.255,
              0.26,
              sill,
            );
            face(frames, mid - 0.043, mid + 0.043, y + 1.07, stop, 0.124, wood);
          }
        }
        for (const u of [0.26, len - 0.26])
          strip(u - 0.17, u + 0.17, base, top, 0.244, 0.25, stucco);
        strip(0, len, top - 0.39, top - 0.22, 0.37, 0.39, wood);
        strip(0, len, top - 0.22, top, 0.44, 0.48, stucco);
      }
      if (detailed && len > 3 && d < 55) {
        const chalk = tint(0xbcb7a3),
          iron = tint(0x514e46);
        if (pitched) {
          strip(0, len, top - 0.16, top - 0.03, 0.435, 0.47, trim);
          if (!map.eco && d < 29 && len > 2.2) {
            // Exposed timber ends under the eaves.
            for (let a = 0.37; a < len - 0.22; a += 0.79)
              strip(
                a - 0.043,
                a + 0.043,
                top - 0.26,
                top - 0.155,
                0.39,
                0.4,
                trim,
              );
          }
        }
        // Drainpipes, coping and ventilation blocks follow each mapped wall.
        strip(0.15, 0.238, base + 0.04, top - 0.08, 0.175, 0.118, iron);
        for (let y = base + 0.6; y < top - 0.4; y += 1.5)
          strip(0.125, 0.26, y, y + 0.056, 0.204, 0.16, plinth);
        if (!pitched) strip(0, len, top - 0.065, top + 0.19, 0.19, 0.36, chalk);
        if (primary) {
          if (!business && d < 35 && seed > 0.44 && len > 4 && pitched) {
            // Bamboo sun shades mounted just beneath the clay eaves.
            const a = 0.5,
              b = Math.min(len - 0.4, a + width * 1.42),
              y = base + Math.min(2.85, step - 0.35);
            const slats = 5 + (id % 10);
            strip(a - 0.08, b + 0.08, y, y + 0.081, 0.5, 0.23, trim);
            for (let j = 0; j < slats; j++)
              face(
                frames,
                a,
                b,
                y - 0.062 * (j + 1),
                y - 0.062 * j - 0.009,
                0.43,
                tint(j % 2 ? 0xd0ac77 : 0xb38558),
              );
            for (const x of [a + 0.12, b - 0.12])
              face(frames, x, x + 0.026, y - 0.062 * slats, y, 0.447, trim);
          }
          if (!business) {
            const count = Math.min(21, Math.floor((len - 0.8) / 0.34));
            for (let i = 0; i < count; i++) {
              const a = 0.4 + i * 0.34;
              face(frames, a, a + 0.284, base + 2.89, base + 3.06, 0.03, iron);
              face(
                frames,
                a + 0.016,
                a + 0.268,
                base + 2.89,
                base + 2.945,
                0.049,
                plinth,
              );
            }
          }
          if ((business || levels > 1 || seed > 0.66) && len > 4.1) {
            const a = len - 1.33,
              y = top - 0.97;
            strip(a, a + 0.92, y, y + 0.51, 0.436, 0.46, chalk);
            for (let i = 0; i < 8; i++)
              face(
                frames,
                a + 0.048,
                a + 0.644,
                y + 0.05 + 0.051 * i,
                y + 0.07 + 0.051 * i,
                0.445,
                iron,
              );
            face(
              frames,
              a + 0.74,
              a + 0.87,
              y + 0.27,
              y + 0.38,
              0.447,
              tint(0x476888),
            );
            strip(a - 0.094, a - 0.036, y - 0.84, y + 0.3, 0.156, 0.12, iron);
          }
        }
      }
      if (renderShop) {
        for (let q = 0; q < n; q++) {
          const u = ((id + q) % 4) * 0.25;
          face(
            facades,
            q * width,
            (q + 1) * width,
            base,
            base + step,
            0.025,
            white,
            [u + 0.004, 0.51, u + 0.246, 0.986],
          );
        }
        if (detailed) {
          for (let q = 0; q <= n; q++)
            strip(
              q * width - 0.09,
              q * width + 0.09,
              base,
              base + step,
              0.2,
              0.22,
              color,
            );
          const y = base + step - 0.62;
          const awning = tint([0x366768, 0x993c30, 0x3e576a, 0x6b604d][id % 4]);
          frames.quad(
            p(-0.1, y, 0),
            p(len + 0.1, y, 0),
            p(len + 0.1, y - 0.26, 1.17),
            p(-0.1, y - 0.26, 1.17),
            awning,
          );
          strip(-0.1, len + 0.1, y - 0.47, y - 0.26, 1.17, 0.065, awning);
          // Layered fabric valances, shop blinds, display rails, external lighting.
          if (d < 39 && len > 3) {
            const stripes = Math.min(90, Math.ceil(len / 0.36));
            for (let j = 0; j < stripes; j++) {
              const l = (j * len) / stripes,
                r = l + (0.99 * len) / stripes;
              if (j % 2 === 0) {
                const linen = tint(0xe9dabe);
                frames.quad(
                  p(l, y + 0.011),
                  p(r, y + 0.011),
                  p(r, y - 0.25, 1.17),
                  p(l, y - 0.25, 1.17),
                  linen,
                );
                face(frames, l, r, y - 0.47, y - 0.26, 1.176, linen);
              }
            }
            for (let j = 0; j < n; j++) {
              const a = j * width,
                b = a + width;
              face(
                litWindows,
                a + 0.22,
                b - 0.22,
                y - 0.21,
                y - 0.112,
                0.34,
                tint(0xf0da9b),
              );
              if (market || /batik|kain|busana/i.test(name || "")) {
                strip(
                  a + 0.11,
                  b - 0.11,
                  base + 2.12,
                  base + 2.19,
                  0.61,
                  0.08,
                  trim,
                );
                for (let i = 0; i < 6; i++) {
                  const l = a + 0.19 + (i * (width - 0.32)) / 6,
                    r = l + (width - 0.38) / 6;
                  const fabric = tint(
                    [0x34545b, 0x80362a, 0xd2b58a, 0xa37335, 0x3f363d][
                      (id + i + j) % 5
                    ],
                  );
                  face(frames, l, r, base + 0.48, base + 2.13, 0.51, fabric);
                  for (let k = 0; k < 3; k++)
                    face(
                      frames,
                      l,
                      r,
                      base + 0.61 + 0.12 * k,
                      base + 0.65 + 0.12 * k,
                      0.517,
                      tint(0xdab571),
                    );
                }
              }
            }
          }
          if (primary && (shop?.name || name))
            signs.push({
              p,
              len,
              y,
              label:
                id === 189847426 ? "TERMINAL MUNTILAN" : shop?.name || name,
              id,
              shop,
              signed,
            });
        }
      }
      if (!detailed && d > 108) continue;
      // Keep a readable silhouette and floor bands beyond the detailed mesh.
      if (!detailed && len > 2.4 && d < 92) {
        face(frames, 0, len, top - 0.23, top, 0.055, trim);
        for (let f = 1; f < Math.min(6, levels); f++)
          face(
            frames,
            0,
            len,
            base + f * step - 0.18,
            base + f * step,
            0.036,
            plinth,
          );
      }
      if (detailed) {
        strip(
          -0.05,
          len + 0.05,
          top - 0.2,
          top,
          overhang,
          overhang + 0.05,
          trim,
        );
        if (primary && len > 4 && levels > 1 && seed > 0.25) {
          const balcony = base + step;
          strip(
            0.12,
            len - 0.12,
            balcony - 0.09,
            balcony + 0.045,
            0.93,
            0.97,
            plinth,
          );
          strip(
            0.1,
            len - 0.1,
            balcony + 0.97,
            balcony + 1.04,
            0.91,
            0.09,
            trim,
          );
          strip(
            0.1,
            len - 0.1,
            balcony + 0.27,
            balcony + 0.31,
            0.91,
            0.06,
            trim,
          );
          const count = Math.min(70, Math.floor(len / 0.2));
          for (let j = 0; j <= count; j++) {
            const w = 0.13 + ((len - 0.26) * j) / count;
            face(
              frames,
              w - 0.017,
              w + 0.017,
              balcony,
              balcony + 1,
              0.89,
              trim,
            );
          }
        }
        if (primary && seed < 0.66 && len > 3) {
          strip(0.21, 0.29, base + 0.22, top - 0.16, 0.25, 0.1, plinth);
          strip(0.17, 0.33, top - 0.32, top - 0.18, overhang, 0.16, plinth);
        }
        face(frames, 0, len, top - 0.43, top - 0.19, 0.014, tint(0x564e40));
        if (!renderShop)
          face(stone, 0, len, base, Math.min(top, base + 0.67), 0.03, plinth, [
            0,
            0,
            len / 2,
            0.36,
          ]);
      }
      if (kind === "roof" || kind === "garage" || len < 1.75) continue;
      const entry = Math.floor(seed * n);
      for (let f = renderShop ? 1 : 0; f < Math.min(5, levels); f++) {
        const y = base + f * step;
        for (let q = 0; q < n; q++) {
          const door = primary && !f && q === entry;
          if (!primary && f === 0 && (q + id) % 3 === 0) continue;
          const center = width * (q + 0.5),
            w = Math.min(width * 0.34, door ? 0.62 : 0.77);
          const a = center - w,
            b = center + w;
          const bottom = y + (door ? 0.12 : 1.08),
            high = y + Math.min(step - 0.53, 2.63);
          if (high <= bottom) continue;
          face(
            frames,
            a - 0.07,
            b + 0.07,
            bottom - 0.05,
            high + 0.08,
            0.047,
            trim,
          );
          face(
            !door && (id + q * 3 + f) % 5 < 2 ? litWindows : glass,
            a,
            b,
            bottom,
            high,
            0.059,
            tint(
              door
                ? 0x483525
                : [0x385863, 0x566254, 0x272927, 0x3f5654][(q + id) % 4],
            ),
          );
          if (!detailed) continue;
          if (!door && !map.eco && d < 36 && (id + q + f) % 3 === 1) {
            // Fabric curtains behind the timber frames, with a shaded top reveal.
            const cloth = tint([0xa89c80, 0x7d8070, 0xaa8d77][(id + q) % 3]);
            for (let k = 0; k < 4; k++) {
              const u = 0.042 * k;
              face(frames, a + u, a + u + 0.039, bottom, high, 0.067, cloth);
              face(frames, b - u - 0.039, b - u, bottom, high, 0.067, cloth);
            }
            face(frames, a, b, high - 0.13, high, 0.069, tint(0x383131));
          }
          if (door && primary && b - a > 0.54) {
            if (
              !business &&
              !attrs.amenity &&
              !kauman &&
              ["yes", "house", "detached", "residential", "terrace"].includes(
                kind,
              )
            ) {
              const [u, , v] = p(center, 0, 1.32),
                [a, , b] = p(center, 0, 0);
              map.doors.push({ x: u, z: v, id, yaw: Math.atan2(u - a, v - b) });
            }
            for (let j = 0; j < 4; j++) {
              const l = a + 0.035 + (j * (b - a - 0.07)) / 4;
              face(
                planks,
                l,
                l + (b - a - 0.07) / 4 - 0.018,
                bottom + 0.04,
                high - 0.34,
                0.072,
                tint(0xa38b65),
                [0, 0, 0.35, 1.35],
              );
            }
            strip(
              b - 0.205,
              b - 0.158,
              bottom + 0.77,
              bottom + 1.09,
              0.121,
              0.061,
              tint(0xdbc188),
            );
            strip(
              a - 0.12,
              b + 0.12,
              bottom - 0.12,
              bottom + 0.01,
              0.48,
              0.51,
              plinth,
            );
          }
          strip(a - 0.12, b + 0.12, bottom - 0.095, bottom, 0.16, 0.18, plinth);
          strip(
            a - 0.14,
            b + 0.14,
            high + 0.06,
            high + 0.14,
            0.21,
            0.22,
            color,
          );
          face(frames, a, b, high - 0.31, high - 0.24, 0.081, trim);
          if (!door) {
            if (seed < 0.34)
              for (let j = 0; j < 5; j++)
                face(
                  frames,
                  a,
                  b,
                  bottom + 0.16 + j * 0.21,
                  bottom + 0.2 + j * 0.21,
                  0.076,
                  trim,
                );
            if (seed > 0.62)
              face(frames, a, b, bottom + 0.55, bottom + 0.61, 0.076, trim);
            face(
              glass,
              a + 0.04,
              b - 0.04,
              high - 0.24,
              high - 0.03,
              0.069,
              tint(0x79928e),
            );
            face(
              frames,
              center - 0.034,
              center + 0.034,
              bottom,
              high,
              0.085,
              trim,
            );
            if (primary && d < 30)
              for (let j = 0; j < 3; j++) {
                const X = a + (j + 1) * w * 0.5;
                face(
                  frames,
                  X - 0.014,
                  X + 0.014,
                  bottom,
                  high - 0.29,
                  0.1,
                  trim,
                );
              }
          } else {
            for (let j = 0; j < 4; j++)
              face(
                frames,
                a + 0.06 + j * 0.5 * w,
                a + 0.5 * w * (j + 1) - 0.025,
                bottom + 0.11,
                high - 0.4,
                0.076,
                tint(0x71533b),
              );
            strip(
              b - 0.14,
              b - 0.093,
              bottom + 0.91,
              bottom + 1.08,
              0.13,
              0.07,
              tint(0xb69a61),
            );
            strip(a - 0.25, b + 0.25, base, base + 0.25, 0.56, 0.58, plinth);
          }
        }
      }
      if (
        primary &&
        detailed &&
        !renderShop &&
        len > 3.4 &&
        way &&
        way.d > way.line[5] / 2 + 2.5
      ) {
        const y = base + Math.min(step - 0.24, 3);
        const L = Math.max(0.12, entry * width - 0.14),
          R = Math.min(len - 0.12, (entry + 1) * width + 0.14);
        const shade = seed < 0.4 ? trim : plinth;
        roofs.quad(
          p(L, y),
          p(R, y),
          p(R, y - 0.37, 1.14),
          p(L, y - 0.37, 1.14),
          roofColor,
          [0, 0, (R - L) / 2, 0.55],
        );
        strip(L, R, y - 0.49, y - 0.36, 1.14, 0.09, trim);
        for (const u of [L + 0.13, R - 0.13]) {
          strip(u - 0.075, u + 0.075, base, y - 0.37, 1, 0.15, color);
          strip(u - 0.115, u + 0.115, base, base + 0.78, 1.04, 0.23, shade);
        }
      }
    }
    if (!pitched) {
      const tris = T.ShapeUtils.triangulateShape(
        ring.map((p) => new T.Vector2(...p)),
        [],
      );
      for (const tri of tris) {
        const [A, B, C] = tri.map((n) => [ring[n][0], top, ring[n][1]]);
        stone.quad(A, B, C, C, tint(0xa59e92), [0, 0, 3, 3]);
      }
    }
  }
  if (signs.length) {
    const panels = new Batch();
    const atlas = paint(768, Math.min(32, signs.length) * 112, (c) => {
      signs
        .slice(0, 32)
        .forEach(({ p, len, y, label, id, shop, signed, mall, mid }, i) => {
          const start = i * 112;
          c.fillStyle = ["#285357", "#762e23", "#1a3c5c", "#e2cba0"][id % 4];
          c.fillRect(0, start, 768, 112);
          c.fillStyle = id % 4 === 3 ? "#3c2b25" : "#fff3da";
          c.font = "bold 61px sans-serif";
          c.textAlign = "center";
          c.fillText(label, 384, start + 78, 728);
          const out = mall ? 0.805 : 0.12,
            H = mall ? 1.94 : 0.79;
          const w = Math.min(len, mall ? 13 : 6.5),
            u = (mid ?? len / 2) - w / 2,
            v = 1 - ((i + 1) * 112) / c.canvas.height;
          panels.quad(
            p(u, y + 0.04, out),
            p(u + w, y + 0.04, out),
            p(u + w, y + H, out),
            p(u, y + H, out),
            white,
            [
              signed > 0 ? 1 : 0,
              v,
              signed > 0 ? 0 : 1,
              v + 112 / c.canvas.height,
            ],
          );
          if (shop) map.signed.add(shop);
        });
    });
    atlas.anisotropy = 8;
    const mat = new T.MeshBasicMaterial({ map: atlas, side: T.DoubleSide });
    mat.userData.local = true;
    panels.finish(root, mat);
  }
  facades.finish(root, material("facades"));
  roofs.finish(root, material("roof"));
  backs.finish(root, material("wall"));
  planks.finish(root, material("wood"));
  frames.finish(root, material("base"));
  stone.finish(root, material("stone"));
  glass.finish(root, glazing);
  litWindows.finish(root, litPane);
  bake(rows);
  return walls;
}
// Sample a metre-scale land-use mask for vegetation. A stable world grid keeps
// the same trees on both sides of a streaming boundary, in two draw calls.
function groves(map, root, x, z, r, low) {
  const selected = map.areas.filter(([, k]) =>
    ["orchard", "forest", "wood", "scrub"].includes(k),
  );
  if (!selected.length || map.site) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2 * r;
  const c = canvas.getContext("2d");
  const a = Math.floor(x) - r,
    b = Math.floor(z) - r;
  c.translate(-a, -b);
  for (const [, kind, ring] of selected) {
    c.beginPath();
    for (const [u, v] of ring) c.lineTo(u, v);
    c.fillStyle =
      kind === "orchard" ? "#00ff00" : kind === "scrub" ? "#0000ff" : "#ff0000";
    c.fill();
  }
  for (const l of map.lines)
    if (l[4] === "road" || l[4] === "water") stroke(c, l, l[5] + 4, "black");
  const px = c.getImageData(0, 0, 2 * r, 2 * r).data;
  const trunks = new Batch(),
    crowns = new Batch(),
    candidates = [];
  const bark = new T.Color(0x604d38);
  for (let i = Math.ceil((a + 2) / 7); i < (a + 2 * r - 3) / 7; i++)
    for (let j = Math.ceil((b + 2) / 7); j < (b + 2 * r - 3) / 7; j++) {
      const n = hash(i, j);
      const u = i * 7 + 4 * n - 2,
        v = j * 7 + 4 * hash(j, i + 1) - 2;
      const idx = 4 * (Math.floor(u - a) + 2 * r * Math.floor(v - b));
      const forest = px[idx] > 160,
        orchard = px[idx + 1] > 160,
        scrub = px[idx + 2] > 160;
      if ((!forest && !orchard && !scrub) || map.solids.blocked(u, v, 0.45))
        continue;
      const y = map.height(u, v),
        h = (forest ? 8 : orchard ? 4 : 1.5) * (1 + 0.53 * n),
        width = h * (0.48 + 0.17 * hash(i, 1));
      if (!scrub) map.solids.post(u, v, 0.19);
      const color = new T.Color(
        orchard ? 0x738143 : forest ? 0x436342 : 0x66773e,
      ).multiplyScalar(0.72 + n * 0.63);
      candidates.push({
        x: u,
        z: v,
        y,
        h,
        w: width,
        kind: scrub ? "scrub" : orchard ? "orchard" : "forest",
        color: color.getHex(),
        n,
      });
    }
  const budget = budgets[map.visualProfile] || (map.eco ? budgets.eco : low ? budgets.low : budgets.high);
  const near = selectNear(candidates, x, z, budget.radius, budget.grove);
  const chosen = new Set(near);
  addProceduralTrees(root, near, budget, true);
  for (const t of candidates) {
    if (chosen.has(t)) continue;
    const { x: u, z: v, y, h, w: width, kind, n } = t,
      scrub = kind === "scrub",
      color = new T.Color(t.color);
    for (let l = 0; l < 2; l++) {
      const angle = n * 2.4 + (l * Math.PI) / 2,
        dx = Math.cos(angle),
        dz = Math.sin(angle);
      const p = (d, k) => [u + dx * d, y + k, v + dz * d];
      if (!scrub)
        trunks.quad(
          p(-0.18, -0.25),
          p(0.18, -0.25),
          p(0.09, h * 0.8),
          p(-0.09, h * 0.8),
          bark,
        );
      crowns.quad(
        p(-width, h * 0.24),
        p(width, h * 0.24),
        p(width, h * 1.2),
        p(-width, h * 1.2),
        color,
      );
      if (!low && l === 0)
        crowns.quad(
          [u - width, y + h * 0.65, v - width],
          [u + width, y + h * 0.65, v - width],
          [u + width, y + h * 0.86, v + width],
          [u - width, y + h * 0.86, v + width],
          color,
        );
    }
  }
  trunks.finish(root, material("base"));
  crowns.finish(root, material("leaves"));
}
function details(map, root, x, z, low, trees) {
  const props = group(root),
    lamps = [],
    signs = [];
  const range = low ? 62 : 95;
  const geometric = [],
    treeCandidates = [],
    budget = budgets[map.visualProfile] || (map.eco ? budgets.eco : low ? budgets.low : budgets.high);
  const roadProps = [], powerAnchors=[];
  const anchor = (a,b,margin=.42,maxShift=8)=>safeRoadside(map.roadIndex,a,b,{margin,maxShift,blocked:(u,v)=>map.solids.blocked(u,v,margin),valid:map.valid});
  function tree(a, b, size) {
    const safe=anchor(a,b,.3+size*.19,3.5);if(!safe)return;
    a=safe.x;b=safe.z;
    map.solids.post(a, b, 0.18 * size);
    trees.push([a, b, size]);
    const y = map.height(a, b);
    treeCandidates.push({
      x: a,
      z: b,
      y,
      h: 6.05 * size,
      w: 2.55 * size,
      size,
      kind: "street",
      color: 0x647845,
    });
  }
  function renderTree({ x: a, z: b, y, size }) {
    const near = !map.eco && distance(x, z, a, b) < 36;
    if (near) {
      for (let j = 0; j < 6; j++) {
        const t = j * 2.4 + a,
          dx = Math.cos(t) * size,
          dz = Math.sin(t) * size;
        rod(
          props,
          [a, y + size * 0.44, b],
          [a + dx * 0.56, y - 0.02, b + dz * 0.56],
          0.14 * size,
          0x8d7760,
          "wood",
        );
        rod(
          props,
          [a + 0.13, y + size * (2.3 + j * 0.32), b],
          [a + dx * 2.12, y + size * (4 + j * 0.31), b + dz * 2.12],
          0.125 * size,
          0x847465,
          "wood",
        );
        part(
          props,
          "plane",
          a + dx * 2.2,
          y + (4.2 + j * 0.39) * size,
          b + dz * 2.2,
          3.56 * size,
          3.08 * size,
          1,
          j % 2 ? 0x778649 : 0x627240,
          "leaves",
          0.23 + 0.16 * (j % 3),
          t,
        );
      }
    }
    rod(
      props,
      [a, y - 0.3, b],
      [a + 0.15, y + 4 * size, b],
      0.33 * size,
      0x948677,
      "wood",
    );
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4;
      const u = a + Math.cos(angle) * size,
        v = b + Math.sin(angle) * size;
      if (i < 3)
        rod(
          props,
          [a, y + 2.25 * size, b],
          [u, y + 4.4 * size, v],
          0.145 * size,
          0x998c71,
          "wood",
        );
      part(
        props,
        "plane",
        u,
        y + (4.1 + i * 0.43) * size,
        v,
        4.8 * size,
        4.3 * size,
        1,
        i % 2 ? 0x7c8943 : 0x658242,
        "leaves",
        (i % 3) * 0.55,
        angle,
      );
    }
  }
  function pole(a, b, angle, type) {
    const safe=anchor(a,b,.48,8);if(!safe)return null;
    a=safe.x;b=safe.z;
    roadProps.push({x:a,z:b,type});
    map.solids.post(a, b, 0.11);
    const g = group(props, a, map.height(a, b), b);
    g.rotation.y = angle;
    const lamp = type === "street_lamp",
      h = lamp ? 6 : type==="pole" ? 7.2 : 3;
    cyl(g, 0, h / 2, 0, 0.097, h, 0.097, 0x4a5152);
    if (lamp) {
      rod(g, [0, 5.73, 0], [1.24, 6.2, 0], 0.068, 0x434644);
      box(g, 1.24, 6.2, 0, 0.67, 0.12, 0.32, 0xffdda4, "glow");
      const pos = new T.Vector3(1.24, 6, 0)
        .applyQuaternion(g.quaternion)
        .add(g.position);
      lamps.push(pos);
    } else if (type === "traffic_signals") {
      box(g, 0, 2.72, 0, 0.35, 1.05, 0.29, 0x161919);
      for (const i of [-1, 0, 1])
        cyl(
          g,
          0,
          2.7 + i * 0.306,
          0.16,
          0.222,
          0.064,
          0.222,
          i === 1 ? 0xff371d : 0x30332b,
          i === 1 ? "glow" : "base",
          Math.PI / 2,
        );
    } else if (type === "bus_stop")
      box(g, 0, 2.66, 0, 0.76, 0.63, 0.111, 0x194b84);
    else if(type==="pole"){
      rod(g,[-.38,h-.18,0],[.38,h-.18,0],.09,0x3f413a,"metal");
      for(const X of [-.31,.31])cyl(g,X,h-.07,0,.1,.22,.1,0x8c8c80,"stone");
      powerAnchors.push({x:a,z:b,y:map.height(a,b)+h-.04});
    }
    return {x:a,z:b};
  }
  for (const [a, b, type] of map.objects) {
    if (distance(a, b, x, z) > range) continue;
    if (type === "entrance") continue;
    if (type === "tree") {
      tree(a, b, 1);
      continue;
    }
    const y = map.height(a, b);
    if (type === "traffic_signals" || type === "bus_stop") {
      const hit = nearest(a, b, map.lines);
      if (hit) {
        const r = hit.line[5] / 2 + 0.46;
        pole(
          hit.x - r * Math.cos(hit.angle),
          hit.z + r * Math.sin(hit.angle),
          hit.angle,
          type,
        );
      }
    } else if (type === "street_lamp" || type === "pole") pole(a, b, 0, type);
    else if (type !== "crossing") {
      const radius=type==="bench"?1: type==="tower"?.55:.32;
      const p=anchor(a,b,radius,4); if(!p)continue;
      const u=p.x,v=p.z,Y=map.height(u,v);
      if(type==="bench"){box(props,u,Y+.45,v,1.8,.25,.53,0x724a31);map.solids.line(u-.78,v,u+.78,v,.25);}
      else if(type==="tower"){cyl(props,u,Y+9,v,.45,18,.45,0x925747);map.solids.post(u,v,.45);roadProps.push({x:u,z:v,type});}
      else {cyl(props,u,Y+.5,v,.19,1,.19,0x53574d);map.solids.post(u,v,.14);}
    }
  }
  function powerAnchor(a,b,maxShift=8){
    // Reuse real mapped or already placed supports where close; no duplicate
    // cylinder at every polyline bend. Validate clearance before adding.
    const old=powerAnchors.find(p=>distance(a,b,p.x,p.z)<2.2);
    if(old)return old;
    const p=anchor(a,b,.62,maxShift);if(!p)return null;
    const existing=powerAnchors.find(q=>distance(p.x,p.z,q.x,q.z)<2.2);
    if(existing)return existing;
    const h=7.2, y=map.height(p.x,p.z);
    cyl(props,p.x,y+h*.5,p.z,.17,h,.17,0x50493e,"wood");
    rod(props,[p.x-.42,y+h-.14,p.z],[p.x+.42,y+h-.14,p.z],.09,0x4c4b43,"metal");
    map.solids.post(p.x,p.z,.14);roadProps.push({x:p.x,z:p.z,type:"power-support"});
    const q={x:p.x,z:p.z,y:y+h-.03};powerAnchors.push(q);return q;
  }
  function powerWire(A,B,offset=0){
    if(!A||!B||distance(A.x,A.z,B.x,B.z)<1)return;
    const len=distance(A.x,A.z,B.x,B.z),n=Math.min(24,Math.max(4,Math.ceil(len/4)));
    const point=i=>{
      const t=i/n,px=A.x+(B.x-A.x)*t,pz=A.z+(B.z-A.z)*t;
      const y=A.y+(B.y-A.y)*t-Math.sin(Math.PI*t)*Math.min(.65,len*.012)+offset;
      return [px,Math.max(y,map.height(px,pz)+6.5),pz];
    };
    for(let j=0;j<n;j++)rod(props,point(j),point(j+1),.032,0x242a2c,"metal");
  }
  const used = [];
  const streetNames = new Set();
  for (const l of map.lines) {
    const [a, b, u, v, type, width] = l;
    const len = Math.hypot(u - a, v - b);
    if (len < 1) continue;
    const nx = (b - v) / len,
      nz = (u - a) / len;
    const angle = Math.atan2(-nz, nx);
    if (type === "power" || type === "barrier") {
      if (distance(x, z, a, b) > range) continue;
      if (
        type === "barrier" &&
        ["wall", "city_wall", "retaining_wall", "hedge", "kerb"].includes(
          l[9]?.barrier,
        )
      ) {
        const h =
          l[9].barrier === "kerb"
            ? 0.18
            : Math.min(4, parseFloat(l[9].height) || 1.62);
        const m = map.height(a, b),
          M = map.height(u, v);
        box(
          props,
          (a + u) / 2,
          (m + M + h) / 2 - 0.06,
          (b + v) / 2,
          0.22,
          h + 0.12,
          Math.hypot(len, M - m),
          l[9].barrier === "hedge" ? 0x526238 : 0xc0b39b,
          "stone",
          -Math.atan2(M - m, len),
          Math.atan2(u - a, v - b),
        );
        continue;
      }
      if(type==="power"){
        const A=powerAnchor(a,b),B=powerAnchor(u,v);
        powerWire(A,B,0);powerWire(A,B,.23);
        continue;
      }
      const y=1.07;
      rod(props,[a,map.height(a,b)+y,b],[u,map.height(u,v)+y,v],width,0x40372d);
      if(map.roadIndex.clearance(a,b)>.22)cyl(props,a,map.height(a,b)+y/2,b,.14,y,.14,0x494743);
    }
    if (type !== "road" || width < 4) continue;
    if (l[9]?.bridge && l[9].bridge !== "no" && distance(x, z, a, b) < 100) {
      for (const side of [-1, 1]) {
        const point = (t, h) => {
          const px = a + (u - a) * t + nx * side * (width * 0.5 + 0.08),
            pz = b + (v - b) * t + nz * side * (width * 0.5 + 0.08);
          return [px, map.height(px, pz) + h, pz];
        };
        for (const h of [0.51, 0.98])
          rod(props, point(0, h), point(1, h), 0.105, 0xc4913c);
        for (let j = 0; j < Math.ceil(len / 3); j++)
          box(
            props,
            ...point(j / Math.ceil(len / 3), 0.51),
            0.24,
            1.17,
            0.24,
            0x979382,
            "stone",
          );
      }
    }
    if (width >= 6 && len > 9 && distance(x, z, a, b) < 100) {
      for (const side of [-1, 1]) {
        const r = width / 2;
        for (let n = 0; n < len; n += 2.5) {
          const t = Math.min(len, n + 2.5);
          const A = a + nx * side * r + ((u - a) * n) / len,
            B = b + nz * side * r + ((v - b) * n) / len;
          const C = a + nx * side * r + ((u - a) * t) / len,
            D = b + nz * side * r + ((v - b) * t) / len;
          const mx=(A+C)/2,mz=(B+D)/2;
          if(map.roadIndex.local(mx,mz).some(o=>o!==l&&o[10]!==l[10]&&o[5]>=2.5&&roadProjection(o,mx,mz)?.clearance<.42))continue;
          const h = map.height(A, B),
            H = map.height(C, D);
          box(
            props,
            (A + C) / 2,
            (h + H) / 2 + 0.04,
            (B + D) / 2,
            0.17,
            0.17,
            t - n + 0.01,
            n % 5 === 0 ? 0xbdb8a7 : 0x454743,
            "base",
            -Math.atan2(H - h, t - n),
            Math.atan2(C - A, D - B),
          );
        }
      }
      if (
        len > 18 &&
        distance(a, b, 16481.68, 33834.2) > 42 &&
        distance(u, v, 16481.68, 33834.2) > 42
      ) {
        const A=powerAnchor(a-nx*(width/2+1.62),b-nz*(width/2+1.62),5);
        const B=powerAnchor(u-nx*(width/2+1.62),v-nz*(width/2+1.62),5);
        powerWire(A,B,0);powerWire(A,B,.27);
      }
    }
    // The central shopping promenade uses paired lanterns and granite bollards.
    if (heritage(l)) {
      for (let t = 2; t < len - 1; t += 3.25) {
        const px = a + ((u - a) * t) / len,
          pz = b + ((v - b) * t) / len;
        if (distance(x, z, px, pz) > range) continue;
        const idx = Math.floor(t / 3.25);
        for (const side of [-1, 1]) {
          const pos=anchor(px+nx*side*(width*.5+.53),pz+nz*side*(width*.5+.53),.5,2.1);
          if(!pos)continue;
          const X=pos.x,Z=pos.z,Y=map.height(X,Z);
          roadProps.push({x:X,z:Z,type:"promenade-post"});
          map.solids.post(X, Z, 0.24);
          if (idx % 6 !== 2) {
            ball(props, X, Y + 0.215, Z, 0.54, 0.52, 0.54, 0x726f64, "stone");
            continue;
          }
          const g = group(props, X, Y, Z);
          g.rotation.y = angle;
          const iron = 0x1b4838,
            brass = 0xc59a50;
          cyl(g, 0, 2.34, 0, 0.106, 4.68, 0.106, iron);
          cyl(g, 0, 0.41, 0, 0.32, 0.82, 0.32, iron);
          for (const h of [0.15, 0.72, 3.62, 4.38])
            cyl(
              g,
              0,
              h,
              0,
              h < 1 ? 0.37 : 0.18,
              0.085,
              h < 1 ? 0.37 : 0.18,
              brass,
            );
          for (const side of [-1, 1]) {
            rod(g, [0, 3.68, 0], [0, 4.29, side * 0.74], 0.068, iron);
            rod(g, [0, 4.3, 0], [0, 4.3, side * 0.74], 0.07, iron);
            ball(g, 0, 4.07, side * 0.74, 0.34, 0.42, 0.34, 0xffe6ae, "glow");
            cyl(g, 0, 4.29, side * 0.74, 0.43, 0.13, 0.43, iron);
          }
          lamps.push(new T.Vector3(X, Y + 4, Z));
          const dx = nx * side,
            dz = nz * side;
          if (side === 1) tree(X + dx * 1.9, Z + dz * 1.9, 1.32);
          else {
            const bench = group(props, X + dx * 1.55, Y, Z + dz * 1.55);
            bench.rotation.y = angle;
            const { x: bx, z: bz } = bench.position;
            map.solids.line(
              bx - 0.77 * Math.sin(angle),
              bz - 0.77 * Math.cos(angle),
              bx + 0.77 * Math.sin(angle),
              bz + 0.77 * Math.cos(angle),
              0.28,
            );
            for (const q of [-1, 1])
              box(bench, 0, 0.24, q * 0.68, 0.49, 0.48, 0.09, iron);
            for (let j = 0; j < 4; j++)
              box(
                bench,
                j * 0.14 - 0.21,
                0.5,
                0,
                0.12,
                0.08,
                1.84,
                0x97603b,
                "wood",
              );
            for (let j = 0; j < 3; j++)
              box(
                bench,
                side * 0.26,
                0.62 + 0.13 * j,
                0,
                0.07,
                0.11,
                1.84,
                0x97603b,
                "wood",
              );
          }
        }
      }
      continue;
    }
    const seed = hash(a, b);
    for (let t = 5; t < len; t += 11) {
      const side = Math.floor(t / 11) % 2 ? 1 : -1;
      const j = a + ((u - a) * t) / len,
        k = b + ((v - b) * t) / len;
      if (
        distance(j, k, x, z) > range ||
        used.some((p) => distance(j, k, ...p) < 7)
      )
        continue;
      used.push([j, k]);
      const r = width / 2 + 0.92;
      const A = j + nx * side * r,
        B = k + nz * side * r;
      // Leave sight lines open at entrances and on the Tugu approach.
      if (
        distance(A, B, 15707, 30525) < 16 ||
        distance(A, B, 15822, 26912) < 15 ||
        distance(A, B, 16457, 33844) < 6
      )
        continue;
      if (A > 135 && A < 156 && B > 22 && B < 45) continue;
      if (Math.abs(A + 32) < 5 && Math.abs(B - 50) < 15) continue;
      if (map.roadIndex.clearance(A,B)<.32) continue;
      // Reuse the existing atlas, one plaque per named street on a clear verge.
      if (
        width >= 5 &&
        t === 5 &&
        l[6] &&
        !heritage(l) &&
        len > 17 &&
        streetNames.size < 5 &&
        !streetNames.has(l[6]) &&
        !map.solids.blocked(A, B, 0.55) &&
        Math.hypot(A, B) > 125 &&
        Math.hypot(A - 16482, B - 33834) > 55
      ) {
        streetNames.add(l[6]);
        signs.push({
          a: A,
          b: B,
          theta: Math.atan2(j - A, k - B),
          street: true,
          spot: {
            name: l[6].replace(/^Jalan /, "Jl. "),
            jenis: "",
            id: "way/" + l[10],
          },
        });
        continue;
      }
      if (t % 33 < 11 && l[9]?.lit !== "no")
        pole(A, B, angle + (side > 0 ? Math.PI : 0), "street_lamp");
      else tree(A, B, 0.83 + seed * 0.52);
      if (
        t % 33 < 11 &&
        seed > 0.68 &&
        distance(j, k, 16481.68, 33834.2) > 40
      ) {
        const flag=anchor(j-nx*side*r,k-nz*side*r,.45,2);
        if(!flag)continue;
        const g=group(props,flag.x,map.height(flag.x,flag.z),flag.z);
        roadProps.push({x:flag.x,z:flag.z,type:"flag"});map.solids.post(flag.x,flag.z,.1);
        g.rotation.y = angle;
        cyl(g, 0, 2, 0, 0.036, 4, 0.036, 0x72614f);
        for (let f = 0; f < 2; f++)
          box(
            g,
            0.55,
            3.82 - f * 0.32,
            0,
            1.1,
            0.32,
            0.016,
            f ? 0xffffff : 0xd32b21,
            "base",
            0,
            0,
            -0.12,
          );
      }
    }
  }
  for (const spot of map.spots) {
    if (
      map.signed.has(spot) ||
      !spot.name ||
      distance(x, z, spot.x, spot.z) > range ||
      (!spot.contoh && spot.grup !== "reklame")
    )
      continue;
    const major = nearest(spot.x, spot.z, map.lines, (l) => l[5] >= 5);
    const hit =
      major && major.d < 24
        ? major
        : nearest(spot.x, spot.z, map.lines, (l) => l[5] >= 2.5);
    if (!hit || hit.d > 45) continue;
    const theta = Math.atan2(hit.x - spot.x, hit.z - spot.z);
    const r = hit.line[5] / 2 + 0.72;
    const a = hit.x - r * Math.sin(theta),
      b = hit.z - r * Math.cos(theta);
    if (signs.some((o) => distance(o.a, o.b, a, b) < 2.6)) continue;
    const safe=anchor(a,b,.65,3);
    if(safe)signs.push({a:safe.x,b:safe.z,theta,spot});
  }
  if (signs.length) {
    // Stay inside a 4096-pixel texture even on crowded commercial streets.
    signs.length = Math.min(64, signs.length);
    const rows = Math.ceil(signs.length / 2);
    const atlas = paint(1024, 128 * rows, (c) => {
      signs.forEach(({ spot, street }, i) => {
        const a = 512 * (i % 2),
          b = Math.floor(i / 2) * 128;
        if (street) {
          c.fillStyle = "#105343";
          c.fillRect(a, b, 512, 128);
          c.strokeStyle = "#eee5c8";
          c.lineWidth = 4;
          c.strokeRect(a + 6, b + 6, 500, 116);
          c.textAlign = "center";
          c.fillStyle = "#fff9e3";
          c.font = "bold 58px sans-serif";
          c.fillText(spot.name.toUpperCase(), a + 256, b + 84, 474);
          return;
        }
        const id = Number(spot.id.split("/")[1]);
        c.fillStyle =
          ["#a92c22", "#005c54", "#143a63", "#5a222d"][id % 4] || "#253346";
        c.fillRect(a, b, 512, 128);
        c.fillStyle = "#ffbf45";
        c.fillRect(a, b + 4, 512, 5);
        c.fillRect(a, b + 119, 512, 5);
        c.font = "bold 45px sans-serif";
        c.textAlign = "center";
        c.fillStyle = "white";
        c.fillText(spot.name, a + 256, b + 69, 482);
        c.font = "bold 20px sans-serif";
        c.fillText(spot.jenis.toUpperCase(), a + 256, b + 105, 460);
      });
    });
    atlas.anisotropy = 8;
    const batch = new Batch();
    signs.forEach(({ a, b, theta, street }, i) => {
      const y = map.height(a, b);
      const point = (x, z) => [
        a + x * Math.cos(theta),
        y + z,
        b - x * Math.sin(theta),
      ];
      const u = (i % 2) * 0.5,
        v = 1 - (Math.floor(i / 2) + 1) / rows;
      batch.quad(
        point(-1.32, 2.17),
        point(1.32, 2.17),
        point(1.32, 2.86),
        point(-1.32, 2.86),
        white,
        [u, v, u + 0.5, v + 1 / rows],
      );
      // A second face keeps type legible from the back of a panel.
      const back = (w, h) => {
        const [X, Y, Z] = point(w, h);
        return [X - 0.029 * Math.sin(theta), Y, Z - 0.029 * Math.cos(theta)];
      };
      batch.quad(
        back(1.32, 2.17),
        back(-1.32, 2.17),
        back(-1.32, 2.86),
        back(1.32, 2.86),
        white,
        [u, v, u + 0.5, v + 1 / rows],
      );
      map.solids.post(a, b, !street && i % 3 === 0 ? 0.52 : 0.12);
      cyl(props, a, y + 1.084, b, 0.071, 2.17, 0.071, 0x484538);
      if (street) return;
      const shade = group(props, a, y, b);
      shade.rotation.y = theta;
      box(
        shade,
        0,
        2.12,
        -0.45,
        2.66,
        0.073,
        1.15,
        i % 2 ? 0x8d3928 : 0x235b62,
        "base",
        0.19,
      );
      for (let j = -4; j <= 4; j++)
        box(
          shade,
          j * 0.294,
          2.026,
          0.106,
          0.289,
          0.158,
          0.044,
          j % 2 ? 0xd6c1a2 : 0x983728,
        );
      box(shade, 0, 2.04, 0.16, 2.17, 0.032, 0.037, 0xffd897, "glow");
      if (i % 3 === 0)
        box(shade, 0, 0.61, -0.38, 1.85, 1.2, 0.6, 0xa48152, "wall");
    });
    const mat = new T.MeshBasicMaterial({ map: atlas, side: T.DoubleSide });
    mat.userData.local = true;
    batch.finish(root, mat);
  }
  if (distance(x, z, 8, -17) < 180) {
    bazaar(props, map, lamps, low);
    waterTower(
      props,
      map,
      trees,
      lamps,
      Math.hypot(x - 8, z + 17) < (low ? 57 : 115),
    );
    for (let i = 0; i < 12; i++) {
      if (i < 7 || i === 11)
        tree(-18 - i * 1.02, -41 + i * 9, 1.25 + hash(i, 1) * 0.54);
      tree(38 + i * 0.3, -45 + i * 9, 1.5);
      tree(i * 9 - 60, -52, 1.4);
    }
    for (let j = 0; j < 18; j++) {
      const b = 64 - 6 * j,
        a = -29.6 + j * 0.78;
      const wall = group(props, a, map.height(a, b), b);
      wall.rotation.y = -0.129;
      if (j === 5 || j === 12) continue;
      map.solids.line(a + 0.39, b - 3, a - 0.39, b + 3, 0.2);
      box(wall, 0, 0.22, 0, 0.34, 0.65, 6.08, 0xe7dabb, "stone");
      box(wall, 0, 0.74, 2.98, 0.43, 1.7, 0.42, 0xf6ead5, "stone");
      box(wall, 0, 1.58, 2.98, 0.53, 0.12, 0.53, 0xffeeda, "stone");
      for (let k = 0; k < 18; k++)
        box(wall, 0, 0.925, -3 + k / 3, 0.035, 0.96, 0.035, 0x37352a);
      box(wall, 0, 1.3, 0, 0.05, 0.055, 6.1, 0x37352a);
      if (j % 2 === 0) {
        cyl(wall, 0, 2, 2.97, 0.044, 4, 0.044, 0x776a58);
        for (const s of [0, 1])
          box(
            wall,
            0,
            3.81 - s * 0.36,
            2.34,
            0.018,
            0.37,
            1.24,
            s ? 0xfaf7ec : 0xd5221c,
            "base",
            -0.11,
            0.3,
          );
      }
      for (let n = 0; n < 8; n++)
        part(
          wall,
          "plane",
          0.34,
          0.47 + hash(n, j) * 0.4,
          n * 0.76 - 3,
          1.5,
          1.6,
          1,
          0x799141,
          "leaves",
          0,
          1.25 + hash(n, j),
        );
    }
    for (const [a, b] of [
      [-27.78, 42],
      [-20.5, -12],
    ]) {
      const stall = group(props, a, map.height(a, b) - 0.12, b);
      stall.rotation.y = -0.129;
      map.solids.line(a + 0.09, b - 0.62, a - 0.09, b + 0.62, 0.57);
      cart(stall, 0, 0);
      const vendor = person(stall, 0xbc8877);
      vendor.body.position.set(0.57, 0.12, 0);
      vendor.body.rotation.y = 1.5;
    }
    for (const b of [47, 61, 24]) {
      const a = -30.53 + (64 - b) * 0.129;
      const bench = group(props, a, map.height(a, b), b);
      map.solids.line(a + 0.1, b - 0.8, a - 0.1, b + 0.8, 0.31);
      bench.rotation.y = -0.129;
      for (const s of [-1, 1])
        box(bench, 0, 0.24, 0.72 * s, 0.46, 0.49, 0.14, 0x484743);
      for (let n = 0; n < 4; n++)
        box(bench, n * 0.14 - 0.18, 0.49, 0, 0.125, 0.065, 2, 0.0 + 0x61442a);
      for (let n = 0; n < 3; n++)
        box(
          bench,
          0.19 + n * 0.03,
          0.61 + n * 0.14,
          0,
          0.08,
          0.116,
          2,
          0x634529,
        );
    }
    tree(-31.1, 42, 1.51);
    tree(-42.8, 46, 1.35);
    tree(-45.5, 19, 1.58);
    for (let n = 0; n < (low ? 36 : 120); n++) {
      const a = -32 + hash(n, 4) * 7,
        b = 33 + hash(n, 5) * 27;
      box(
        props,
        a,
        map.height(a, b) + 0.035,
        b,
        0.063,
        0.016,
        0.14,
        n % 2 ? 0xab8863 : 0x77522f,
        "base",
        0,
        n,
      );
    }
  }
  if (map.site) {
    for (let i = 0; i < (low ? 105 : 180); i++) {
      const a = i * 2.4,
        d = 80 + hash(i, 4) * 58;
      const u = Math.cos(a) * d,
        v = Math.sin(a) * d;
      if (
        Math.max(Math.abs(u), Math.abs(v)) < 71 ||
        Math.min(Math.abs(u), Math.abs(v)) < 5
      )
        continue;
      tree(BX + u, BZ + v, 1.5 + hash(i, 2) * 1.6);
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        lamps.push(new T.Vector3(BX + 6 * s, BASE + 5, BZ + 61 * t));
        lamps.push(new T.Vector3(BX + 4 * s, BASE + 25, BZ + 10 * t));
      }
  }
  if (Math.hypot(x - 155, z - 148) < (low ? 148 : 219))
    liong(props, map, lamps, low);
  landmarks(props, map, lamps, x, z, low);
  promenade(props, map, lamps, x, z);
  geometric.push(
    ...selectNear(treeCandidates, x, z, budget.radius, budget.street),
  );
  const chosen = new Set(geometric);
  for (const t of treeCandidates) if (!chosen.has(t)) renderTree(t);
  bake(props);
  addProceduralTrees(root, geometric, budget, true);
  map.roadProps=roadProps;
  return lamps;
}

function greenTufts(map,root,x,z){
  if(map.site)return;
  const budget=grassBudgets[map.visualProfile] || grassBudgets[map.eco?"eco":"low"];
  const green=map.areas.filter(([id,k])=>!riceField(id)&&["grass","grassland","meadow","park","scrub","orchard","forest","wood","farmland"].includes(k));
  if(!green.length)return;
  const r=budget.radius, size=r*4, canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const c=canvas.getContext("2d",{willReadFrequently:true}), ox=x-r,oz=z-r;
  c.setTransform(2,0,0,2,-2*ox,-2*oz);
  for(const [,kind,ring] of green){
    c.beginPath();for(const [u,v] of ring)c.lineTo(u,v);c.closePath();
    c.fillStyle=kind==="farmland"?"#a9ff00":"#00ff00";c.fill();
  }
  for(const [,kind,ring] of map.areas)if(["water","reservoir","swimming_pool","parking"].includes(kind)){c.beginPath();for(const [u,v] of ring)c.lineTo(u,v);c.closePath();c.fillStyle="#000";c.fill();}
  for(const l of map.lines)if(l[4]==="road"||l[4]==="water")stroke(c,l,l[5]+1.8,"#000");
  const data=c.getImageData(0,0,size,size).data, plants=[];
  for(let j=Math.ceil(oz);j<z+r;j++)for(let i=Math.ceil(ox);i<x+r;i++){
    const a=i+seedAt(i,j,909)*.85,b=j+seedAt(i,j,910)*.85,d=Math.hypot(a-x,b-z);
    if(d>r)continue;
    const u=Math.floor((a-ox)*2),v=Math.floor((b-oz)*2);
    if(u<0||v<0||u>=size||v>=size||data[4*(u+v*size)+1]<180||map.solids.blocked(a,b,.35))continue;
    plants.push({x:a,z:b,y:map.height(a,b),d,color:data[4*(u+v*size)]>100?0x849c49:0x688f43});
  }
  plants.sort((a,b)=>a.d-b.d||a.x-b.x||a.z-b.z);
  addProceduralGrass(root,plants.slice(0,budget.cap),breeze);
}
function dispose(root) {
  if (!root) return;
  root.removeFromParent();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if(o.isReflector){o.dispose();o.geometry.dispose();return;}
    if (o.isInstancedMesh) o.dispose();
    o.geometry.dispose();
    o.customDepthMaterial?.dispose();
    if (o.material.userData.local) {
      o.material.map?.dispose();
      o.material.userData.shade?.dispose();
      o.material.dispose();
    }
  });
}
export function streetWorld(scene) {
  const horizon = group(scene);
  const updateRelief = landscape(horizon);
  const world = {
    horizon,
    nightFx: group(scene),
    traffic: [],
    chunks: [],
    locals: [],
    lamps: [],
  };
  const riders = [
    0xa33420, 0x18282b, 0x434a65, 0x905539, 0x256763, 0x1b1c1e, 0xb5ada1,
  ].map((color, i) => {
    const v = group(scene);
    scooter(v, color);
    const who = person(
      v,
      [0x657888, 0x635948, 0xb37e5a, 0x8b9b80, 0x47403b, 0x952d24, 0x273c44][i],
      i + 1,
    );
    who.pose(0, 0, true);
    // Keep the rider separate so it can lean into turns and look around.
    const figure = who.body;
    v.remove(figure);
    bake(v);
    bake(figure);
    v.add(figure);
    v.userData.rider = figure;
    return v;
  });
  const bus = angkot(scene);
  const walkers = [];
  for (let i = 0; i < 12; i++) {
    const actor = person(
      scene,
      [
        0xee922f, 0xe3c9a4, 0x933b32, 0x718b7d, 0x928578, 0x807d72, 0x24824f,
        0x7d899b, 0x596c77, 0xb4d7d3, 0xe2b848, 0x935844,
      ][i],
      20 + i,
    );
    actor.body.visible = false;
    actor.body.traverse((o) => (o.castShadow = false));
    walkers.push(actor);
  }
  const cars = [0, 1, 2].map((i) => car(scene, i));
  const mobs = [
    riders[0],
    bus,
    cars[0],
    riders[1],
    cars[2],
    cars[1],
    ...riders.slice(2),
  ];
  for (const m of mobs) {
    scene.add(m);
    m.visible = false;
    m.traverse((o) => (o.castShadow = false));
  }
  world.walkers = walkers;
  world.vehicles = mobs.map((o) => ({
    o,
    model: cars.includes(o) ? cars.indexOf(o) : undefined,
    kind: o === bus || cars.includes(o) ? "van" : "bike",
  }));
  traffic(world);
  world.draw = (map, x, z, low, eco = false, profile = null) => {
    map.eco = eco;
    map.visualProfile=profile;
    const nearSite = extent(x, z) < 103;
    if (nearSite) {
      x = BX;
      z = BZ;
    } else { x=Math.round(x/2)*2; z=Math.round(z/2)*2; }
    const r = nearSite ? (low ? 176 : 228) : eco ? 96 : low ? 124 : 192;
    map.site = prepareSite(map, x, z, r);
    map.roadIndex=createRoadIndex(map.lines);
    // Preserve special courtyard levels; grade actual street terrain elsewhere.
    if(!map.site)map.height=createRoadHeight(map.roadIndex,map.height);
    updateRelief(map, x, z, low);
    const root = new T.Group();
    const skirt = new T.Mesh(
      new T.CircleGeometry(705, 48),
      new T.MeshBasicMaterial({
        color: map.site ? 0x5a7451 : 0x616746,
        fog: !map.site,
      }),
    );
    skirt.position.set(x, map.height(x, z) - 32, z);
    skirt.rotation.x = -Math.PI / 2;
    skirt.material.userData.local = true;
    root.add(skirt);
    if (map.site) {
      // Distant tree line surrounds the hill without individual trunk geometry.
      const trees = eco ? 340 : low ? 530 : 900,
        quad = new T.PlaneGeometry(1, 1);
      quad.setAttribute(
        "color",
        new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3),
      );
      const forest = new T.InstancedMesh(quad, material("leaves"), trees);
      const dummy = new T.Object3D();
      for (let i = 0; i < trees; i++) {
        const a = i * 2.4,
          d = 113 + hash(i, 55) * 130,
          s = 17 + hash(i, 1) * 22;
        const u = BX + Math.sin(a) * d,
          v = BZ + Math.cos(a) * d;
        dummy.position.set(u, map.height(u, v) + s * 0.31, v);
        dummy.rotation.set(-0.4, a, 0, "YXZ");
        dummy.scale.set(s * 1.42, s, 1);
        dummy.updateMatrix();
        forest.setMatrixAt(i, dummy.matrix);
        forest.setColorAt(i, new T.Color(i % 2 ? 0x506336 : 0x79844a));
      }
      forest.castShadow = forest.receiveShadow = true;
      root.add(forest);
      const model = temple(low);
      model.position.set(BX, BASE, BZ);
      root.add(model);
    }
    map.solids = collisionGrid();
    map.signed = new Set();
    map.aprons = [];
    map.stalls = [];
    map.doors = [];
    const walls = buildings(map, root, x, z, r, low);
    for (const [, , points] of walls) map.solids.building(points);
    const trees = [];
    world.lamps = details(map, root, x, z, low, trees);
    groves(map, root, x, z, r, low);
    paddy(map, root, x, z, r, low, Batch);
    greenTufts(map,root,x,z);
    const floor = ground(map, x, z, r, low, walls, trees, world.lamps);
    floor.material.userData.local = true;
    root.add(floor);
    if(!map.site)addPlanarWater(root,map,x,z,map.visualProfile||"low",breeze);

    dispose(world.root);
    world.root = root;
    scene.add(root);
    world.map = map;
    world.cx = x;
    world.cz = z;
    world.radius = r;
    const audit=map.roadProps||[];
    root.userData.roadAudit={posts:audit.length,unsafe:audit.filter(p=>map.roadIndex.clearance(p.x,p.z)<.22).length};
    if(typeof globalThis.__lintasQA==="function")globalThis.__lintasQA({x,z,...root.userData.roadAudit,reflector:root.children.some(o=>o.isReflector)});
    world.refreshDistance = nearSite ? 105 : r * 0.4;
    for (const [a, b, u, v, type, , name, road, surface, tags] of map.lines) {
      if (
        type === "barrier" &&
        !["kerb", "gate", "ditch"].includes(tags?.barrier)
      )
        map.solids.line(a, b, u, v, 0.12);
    }
    world.blocked = (a, b, radius = 0.29) => {
      if (map.site && solid(a, b)) return true;
      if (
        !map.valid(a, b) ||
        Math.max(Math.abs(a - x), Math.abs(b - z)) > r - 8
      )
        return true;
      return map.solids.blocked(a, b, radius);
    };
    world.updateRoads(map, x, z, low);
  };
  return world;
}
