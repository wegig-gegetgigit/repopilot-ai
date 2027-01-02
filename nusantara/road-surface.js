// Shared road envelope for render/placement and gameplay height. OSM centre
// lines, widths and metadata remain untouched; grading is a visual terrain
// interpretation, not a survey or a new navigation route.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function roadProjection(l,x,z){
 const [a,b,u,v]=l,dx=u-a,dz=v-b,len=Math.hypot(dx,dz);
 if(!len)return null;
 const t=clamp(((x-a)*dx+(z-b)*dz)/(len*len),0,1), px=a+t*dx,pz=b+t*dz;
 return {line:l,t,x:px,z:pz,d:Math.hypot(x-px,z-pz),dx:dx/len,dz:dz/len,len,clearance:Math.hypot(x-px,z-pz)-l[5]/2};
}
export function createRoadIndex(lines, cell=16) {
 const roads=lines.filter(l=>l[4]==="road"&&Number.isFinite(l[5])&&l[5]>0&&Math.hypot(l[2]-l[0],l[3]-l[1])>.01);
 const buckets=new Map();
 for(const l of roads){
  const pad=l[5]/2+12;
  for(let i=Math.floor((Math.min(l[0],l[2])-pad)/cell);i<=Math.floor((Math.max(l[0],l[2])+pad)/cell);i++)
  for(let j=Math.floor((Math.min(l[1],l[3])-pad)/cell);j<=Math.floor((Math.max(l[1],l[3])+pad)/cell);j++){
   const k=i+","+j;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(l);
  }
 }
 const local=(x,z)=>buckets.get(Math.floor(x/cell)+","+Math.floor(z/cell))||[];
 function nearest(x,z){
  let best=null;for(const l of local(x,z)){const p=roadProjection(l,x,z);if(p&&(!best||p.clearance<best.clearance))best=p;}return best;
 }
 const clearance=(x,z)=>nearest(x,z)?.clearance??Infinity;
 return {roads,local,nearest,clearance};
}
// Keep mapped elevations and a smooth shoulder transition. Centreline grade
// uses locally smoothed DEM samples; blend at intersections by influence.
// Do not grade steps, footways, or bridge/tunnel elevations.
export function createRoadHeight(index,raw) {
 const grade=(p)=>{
  const {line:l,t,len,dx,dz}=p;
  const at=offset=>{const k=clamp(t*len+offset,0,len);return raw(l[0]+dx*k,l[1]+dz*k)};
  // gently smooth only along the road, not across neighbouring buildings.
  return .64*at(0)+.18*at(-5)+.18*at(5);
 };
 return (x,z)=>{
  const terrain=raw(x,z);
  let sum=0,weight=0,blend=0;
  for(const l of index.local(x,z)){
   if(l[5]<2.6||["steps","footway","path","cycleway","pedestrian"].includes(l[7])||l[9]?.bridge&&l[9].bridge!=="no"||l[9]?.tunnel&&l[9].tunnel!=="no")continue;
   const p=roadProjection(l,x,z);if(!p||p.clearance>2.5)continue;
   const amount=1-smooth((p.clearance+.15)/2.65);
   // Never manufacture extreme terrain cuts from sparse elevation data.
   const h=clamp(grade(p),terrain-1.35,terrain+1.35);
   const w=amount/(.8+p.d/l[5]);sum+=h*w;weight+=w;blend=Math.max(blend,amount);
  }
  return weight?terrain+(sum/weight-terrain)*blend:terrain;
 };
}
// Validate *all* overlapping road envelopes, not merely the closest
// centreline. Try the original point, then deterministic shoulder/radial
// candidates. If none is safe, don't create a physical obstacle.
export function safeRoadside(index,x,z,{margin=.42,maxShift=8,blocked=()=>false,valid=()=>true}={}) {
 const safe=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&valid(a,b)&&index.clearance(a,b)>=margin&&!blocked(a,b);
 if(safe(x,z))return {x,z,moved:false};
 if(maxShift<=0)return null;
 const road=index.nearest(x,z), candidates=[];
 if(road){
  const {dx,dz,line:l}=road;
  for(const side of [-1,1])for(const extra of [0,.55,1.2,2.1]){
   const radial=l[5]/2+margin+extra+.04;
   for(const along of [0,1,-1,2,-2,4,-4]){
    candidates.push([road.x-dz*side*radial+dx*along,road.z+dx*side*radial+dz*along]);
   }
  }
 }
 for(let d=.5;d<=maxShift;d+=.5)for(let i=0;i<16;i++){const a=i*Math.PI/8;candidates.push([x+d*Math.cos(a),z+d*Math.sin(a)]);}
 candidates.sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z)||a[0]-b[0]||a[1]-b[1]);
 for(const [a,b] of candidates)if(Math.hypot(a-x,b-z)<=maxShift+.001&&safe(a,b))return {x:a,z:b,moved:true};
 return null;
}
export function roadChains(lines) {
 const groups=new Map();
 for(const l of lines){const id=l[10]??[l[0],l[1],l[2],l[3]].join(",");const k=[id,l[5],l[8],l[6]].join("|");
  if(!groups.has(k))groups.set(k,[]);groups.get(k).push(l);}
 const out=[];
 for(const list of groups.values()){
  const seen=new Set(),nodes=new Map();
  const key=(x,z)=>x+","+z;
  for(const l of list)for(const i of [0,2]){const k=key(l[i],l[i+1]);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(l);}
  function walk(start,idx){
   let next=start,i=idx; const points=[[next[i],next[i+1]]],segments=[];
   while(next&&!seen.has(next)){
    seen.add(next);const j=2-i;points.push([next[j],next[j+1]]);segments.push(next);
    const links=nodes.get(key(next[j],next[j+1]))||[],unspent=links.filter(l=>!seen.has(l));
    if(links.length!==2||unspent.length!==1)break;
    const following=unspent[0];i=following[0]===next[j]&&following[1]===next[j+1]?0:2;next=following;
   }
   return {points,line:start,segments};
  }
  for(const l of list)for(const i of [0,2])if(!seen.has(l)&&(nodes.get(key(l[i],l[i+1]))||[]).length!==2)out.push(walk(l,i));
  for(const l of list)if(!seen.has(l))out.push(walk(l,0));
 }
 return out;
}
