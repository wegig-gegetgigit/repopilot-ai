// Seeded, seamless, GPU-filtered material detail. No network assets, no time
// dependency, no changes to the map, collisions, or original branded textures.
import * as T from "three";
export const surfaceProfiles = Object.freeze({
  base: { frequency: 1.5, strength: .17 },
  wall: { frequency: .7, strength: .30 },
  facades: { frequency: .75, strength: .21 },
  stone: { frequency: .85, strength: .34 },
  wood: { frequency: 1.2, strength: .32 },
  roof: { frequency: .8, strength: .27 },
  tile: { frequency: .85, strength: .28 },
  road: { frequency: .45, strength: .32 },
  grass: { frequency: .65, strength: .34 },
  leaves: { frequency: 1.2, strength: .22 },
  cloth: { frequency: 2.8, strength: .20 },
  soil: { frequency: .7, strength: .32 },
  bark: { frequency: 1.4, strength: .42 },
  foliage: { frequency: 1.6, strength: .37 },
  rice: { frequency: 1.3, strength: .22 },
  skin: { frequency: 12, strength: .08 },
  hair: { frequency: 8, strength: .20 },
  paint: { frequency: 1.9, strength: .12 },
  metal: { frequency: 2.0, strength: .17 },
  rubber: { frequency: 3.2, strength: .25 },
  water: { frequency: .52, strength: .22 },
});
const clamp = (v) => Math.max(0, Math.min(1, v));
const wrap = (x, n) => ((x % n) + n) % n;
const hash = (x, y, seed) => {
  let a = Math.imul(x, 0x1f123bb5) ^ Math.imul(y, 0x5f356495) ^ seed;
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d);
  a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
  return ((a ^ (a >>> 16)) >>> 0) / 4294967295;
};
const fade = (x) => x*x*(3-2*x);
const lerp=(a,b,t)=>a+(b-a)*t;
export function periodicNoise(x,y,n,seed=0) {
  const a=Math.floor(x*n), b=Math.floor(y*n);
  const u=fade(x*n-a),v=fade(y*n-b);
  const sample=(i,j)=>hash(wrap(i,n),wrap(j,n),seed);
  return lerp(lerp(sample(a,b),sample(a+1,b),u),lerp(sample(a,b+1),sample(a+1,b+1),u),v);
}
export function surfaceHeight(kind,u,v) {
  u=wrap(u,1);v=wrap(v,1);
  const seed=(kind||"base").split("").reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0),17);
  const n=(f,s=0)=>periodicNoise(u,v,f,seed+s);
  const coarse=n(4), medium=n(16,1), fine=n(64,2);
  const noise=.40*coarse+.34*medium+.26*fine;
  const groove=(x)=>Math.pow(.5+.5*Math.cos(2*Math.PI*x),12);
  const grain=(x,y)=>.5+.5*Math.sin(2*Math.PI*(x+1.8*periodicNoise(u,v,8,seed+8)));
  switch(kind) {
    case "bark": return clamp(.22+.37*noise+.40*grain(13*u,v));
    case "wood": return clamp(.27+.38*noise+.32*grain(8*u,v));
    case "roof": return clamp(.25+.47*noise+.27*(1-groove(4*u+.05*Math.sin(2*Math.PI*v))));
    case "tile": return clamp(.22+.47*noise+.25*(1-Math.max(groove(u*4),groove(v*4))));
    case "stone": return clamp(.18+.67*noise+.12*(1-groove(v*5+.2*coarse)));
    case "wall": case "facades": return clamp(.14+.71*noise+.12*medium);
    case "road": return clamp(.16+.36*coarse+.24*medium+.34*fine);
    case "grass": case "foliage": case "leaves": return clamp(.20+.35*noise+.43*n(32,4));
    case "soil": return clamp(.15+.38*coarse+.34*medium+.20*fine);
    case "cloth": return clamp(.26+.30*noise+.24*(1-groove(u*16))+.17*(1-groove(v*16)));
    case "rice": return clamp(.31+.32*noise+.30*grain(6*u,v));
    case "skin": return clamp(.23+.38*coarse+.18*medium+.20*fine);
    case "hair": return clamp(.16+.37*noise+.43*grain(18*u,v));
    case "paint": return clamp(.30+.36*coarse+.19*medium+.15*fine);
    case "metal": return clamp(.19+.45*noise+.32*grain(15*v,u));
    case "rubber": return clamp(.16+.50*noise+.30*(1-groove(8*u+8*v)));
    case "water": return clamp(.18+.40*coarse+.23*medium+.15*grain(3*v,u));
    default: return clamp(.20+.62*noise+.14*fine);
  }
}
export function buildSurfacePixels(kind,size=128) {
  const h=new Float32Array(size*size), data=new Uint8Array(size*size*4), normal=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)h[y*size+x]=surfaceHeight(kind,x/size,y/size);
  const at=(x,y)=>h[wrap(y,size)*size+wrap(x,size)];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*(y*size+x), v=Math.round(255*at(x,y));
    data.set([v,v,v,255],i);
    const nx=(at(x-1,y)-at(x+1,y))*2.5,ny=(at(x,y-1)-at(x,y+1))*2.5,l=Math.hypot(nx,ny,1);
    normal.set([Math.round(127.5*(1+nx/l)),Math.round(127.5*(1+ny/l)),Math.round(127.5*(1+1/l)),255],i);
  }
  return {data,normal,size};
}
const cached=new Map();
function texture(bytes,size) {
  const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter;
  t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true;
  return t;
}
export function surfaceTexture(kind) {
  if(!cached.has(kind)){
    const p=buildSurfacePixels(kind);
    cached.set(kind,{albedo:texture(p.data,p.size),normal:texture(p.normal,p.size)});
  }
  return cached.get(kind);
}
// Retain the preceding custom shaders (cloth weave, wet asphalt, wind, etc.),
// and distinguish program cache entries so material classes never swap shaders.
export function applyProceduralSurface(mat,kind,normalDetail=false) {
  const profile=surfaceProfiles[kind];
  if(!profile||mat.userData.proceduralSurface) return mat;
  const lookup=surfaceTexture(kind);
  const before=mat.onBeforeCompile, cache=mat.customProgramCacheKey.bind(mat);
  const key=cache();
  mat.userData.proceduralSurface=kind;
  const weather=["wall","facades","stone","wood","roof","tile","road","soil","bark"].includes(kind);
  if(weather)mat.userData.weathering=true;
  mat.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer);
    s.uniforms.procDetail={value:lookup.albedo};
    s.uniforms.procScale={value:profile.frequency};
    s.uniforms.procStrength={value:profile.strength};
    s.vertexShader="varying vec3 procPos; varying vec3 procNormal;\n"+s.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nprocPos=position; procNormal=normal;");
    s.fragmentShader="varying vec3 procPos; varying vec3 procNormal; uniform sampler2D procDetail; uniform float procScale,procStrength;\n"+s.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      vec3 pn=abs(normalize(procNormal+vec3(.0001)));
      // Tri-planar blend is continuous across corners and stable in object space.
      vec3 weights=pow(pn,vec3(4.)); weights/=max(.0001,weights.x+weights.y+weights.z);
      float detail=texture2D(procDetail,procPos.yz*procScale).r*weights.x
        +texture2D(procDetail,procPos.xz*procScale).r*weights.y
        +texture2D(procDetail,procPos.xy*procScale).r*weights.z;
      diffuseColor.rgb*=1.+(detail-.5)*2.*procStrength;
      ${weather?`
      // Broad, non-animated stains and streaks washed into the original surface.
      float age=texture2D(procDetail,vec2(procPos.x+procPos.z,procPos.y*.34)*.085).r;
      float moss=smoothstep(.54,.78,age)*(.22+.48*pn.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.68,.76,.52),moss*.38);
      diffuseColor.rgb*=1.-.14*smoothstep(.57,.82,age)*(.4+.6*(1.-pn.y));
      `:""}
      
      `);
  };
  mat.customProgramCacheKey=()=>key+"|procedural:"+kind;
  if(normalDetail&&(mat.isMeshStandardMaterial||mat.isMeshPhongMaterial)){
    mat.normalMap=lookup.normal;
    const strength=kind==="skin"?.08:kind==="cloth"?.18:kind==="paint"?.08:kind==="stone"||kind==="bark"?.45:.3;
    mat.normalScale.set(strength,strength);
  }
  return mat;
}
