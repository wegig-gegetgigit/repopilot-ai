import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { contains } from "./geography.js";
const kinds=new Set(["water","reservoir","swimming_pool"]);
const area=ring=>Math.abs(ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1]},0))/2;
export function selectReflectiveWater(map,x,z,radius=48){
 const matches=[];
 for(const [id,kind,ring] of map.areas||[]){
   if(!kinds.has(kind)||ring.length<3)continue;
   const a=area(ring);if(a<12||a>9000)continue;
   const cx=ring.reduce((s,p)=>s+p[0],0)/ring.length,cz=ring.reduce((s,p)=>s+p[1],0)/ring.length;
   const d=Math.hypot(cx-x,cz-z);
   if(d>radius||!contains(cx,cz,ring))continue;
   const samples=[...ring,[cx,cz]];
   if(samples.some(([u,v])=>!map.valid(u,v)))continue;
   const hs=samples.map(([u,v])=>map.height(u,v)),min=Math.min(...hs),max=Math.max(...hs);
   // A rushing river or sloping water polygon cannot be represented by one
   // reflection plane. Keep its existing terrain-following appearance.
   if(!Number.isFinite(min)||max-min>.8)continue;
   if((map.lines||[]).some(l=>l[4]==="road"&&[0,.25,.5,.75,1].some(t=>contains(l[0]+(l[2]-l[0])*t,l[1]+(l[3]-l[1])*t,ring))))continue;
   matches.push({id,kind,ring,cx,cz,y:max+.028,d,area:a});
 }
 return matches.sort((a,b)=>a.d-b.d||b.area-a.area||String(a.id).localeCompare(String(b.id)))[0]||null;
}
const shader={
 name:"WaterPlanarFresnel",
 uniforms:{...Reflector.ReflectorShader.uniforms,waterTime:{value:0}},
 vertexShader:`
 uniform mat4 textureMatrix;
 varying vec4 vReflection;
 varying vec3 vWaterView,vWaterNormal;
 varying vec2 vWaterCoord;
 #include <common>
 #include <logdepthbuf_pars_vertex>
 void main(){
  vReflection=textureMatrix*vec4(position,1.);
  vec4 mv=modelViewMatrix*vec4(position,1.);
  vWaterView=-mv.xyz;vWaterNormal=normalize(normalMatrix*vec3(0.,0.,1.));
  vWaterCoord=position.xy;
  gl_Position=projectionMatrix*mv;
  #include <logdepthbuf_vertex>
 }`,
 fragmentShader:`
 uniform vec3 color;
 uniform sampler2D tDiffuse;
 uniform float waterTime;
 varying vec4 vReflection;
 varying vec3 vWaterView,vWaterNormal;
 varying vec2 vWaterCoord;
 #include <common>
 #include <logdepthbuf_pars_fragment>
 void main(){
  #include <logdepthbuf_fragment>
  float phase=vWaterCoord.x*.9+vWaterCoord.y*.53+waterTime*.6;
  vec2 ripple=vec2(sin(phase),cos(phase*1.7))*.0012;
  vec2 st=vReflection.xy/vReflection.w+ripple;
  vec3 refl=texture2D(tDiffuse,clamp(st,vec2(.003),vec2(.997))).rgb;
  float fresnel=.28+.65*pow(1.-abs(dot(normalize(vWaterView),normalize(vWaterNormal))),3.);
  vec3 tint=color*(.92+.08*sin(phase));
  gl_FragColor=vec4(mix(tint,refl,fresnel),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
};
export function addPlanarWater(root,map,x,z,profile,time){
 if(profile==="eco")return null;
 const candidate=selectReflectiveWater(map,x,z,profile==="high"?75:profile==="balanced"?56:38);
 if(!candidate)return null;
 const {ring,cx,cz,y}=candidate,shape=new T.Shape();
 ring.forEach(([a,b],i)=>shape[i?"lineTo":"moveTo"](a-cx,-(b-cz)));
 shape.closePath();
 const g=new T.ShapeGeometry(shape),size=profile==="high"?512:profile==="balanced"?320:192;
 const mirror=new Reflector(g,{color:0x385950,textureWidth:size,textureHeight:size,multisample:0,clipBias:.002,shader});
 mirror.name="mapped-planar-water";mirror.position.set(cx,y,cz);mirror.rotation.x=-Math.PI/2;
 mirror.material.uniforms.waterTime=time;mirror.userData.local=true;
 mirror.userData.waterId=candidate.id;
 mirror.castShadow=false;mirror.receiveShadow=false;
 root.add(mirror);return mirror;
}
