import * as T from "three";
const TAU=Math.PI*2;
const clamp=T.MathUtils.clamp;
const smooth=(x)=>x*x*(3-2*x);
export const UPPER_LEG=.416, LOWER_LEG=.4;
// Stance travels backward relative to the pelvis: a planted foot does not
// swing back and forth like a pendulum. The swing arc clears the road.
export function gaitFoot(phase,side,move,run=0) {
  const p=((phase/TAU+(side===1?0:.5))%1+1)%1;
  const stance=.61-.14*run;
  const span=(.29+.18*run)*clamp(move*1.55,0,1);
  const swing=p>=stance;
  const u=swing?(p-stance)/(1-stance):p/stance;
  const z=swing?span*(1-2*smooth(u)):span*(2*u-1);
  const lift=swing?Math.pow(Math.sin(Math.PI*u),1.7)*(.10+.14*run)*move:0;
  const roll=swing?-.18*Math.sin(TAU*u)*move:0;
  return {z,lift,roll,stance:!swing};
}
// Keep the pelvis within the reach envelope of both ankles. In a wide
// stride this lowers the torso instead of letting the stance foot float.
export function groundedHip(phase,move,run,nominal,ankle=.079) {
  const reach=UPPER_LEG+LOWER_LEG-.003;
  return Math.min(nominal,...[-1,1].map(side=>{
    const foot=gaitFoot(phase,side,move,run);
    return ankle+foot.lift+Math.sqrt(Math.max(0,reach*reach-foot.z*foot.z));
  }));
}
// Two-bone sagittal IK. The negative knee angle always bends backward.
// Inputs are the ankle position in pelvis coordinates.
export function solveLeg(y,z,a=UPPER_LEG,b=LOWER_LEG) {
  const raw=Math.hypot(y,z);
  const d=clamp(raw,Math.abs(a-b)+.001,a+b-.002);
  const target=Math.atan2(-z,-y);
  const hip=target+Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
  const knee=-Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
  return {hip,knee,reach:d};
}
// Continuously deformed tube with a rounded cross-section. Rings use
// blended shoulder/elbow/knee orientation and one shared index surface.
export function bendTube(rings,segments=14) {
  const n=rings.length, count=n*(segments+1);
  const geo=new T.BufferGeometry(), data=new Float32Array(count*3), uv=new Float32Array(count*2), idx=[];
  for(let i=0;i<n;i++)for(let j=0;j<=segments;j++){
    const k=i*(segments+1)+j;
    uv[k*2]=j/segments;uv[k*2+1]=i/(n-1);
    if(i<n-1&&j<segments){const a=k,b=k+segments+1;idx.push(a,b,a+1,a+1,b,b+1);}
  }
  geo.setAttribute("position",new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute("uv",new T.BufferAttribute(uv,2));geo.setIndex(idx);
  function update(angle=0,target=geo) {
    const c=Math.cos(angle),s=Math.sin(angle),p=target.attributes.position;
    for(let i=0;i<n;i++){
      const [y,rx,rz,offset,weight,shift=0,fold=0]=rings[i];
      const bend=angle*weight,cb=Math.cos(bend),sb=Math.sin(bend);
      // Below the joint, traverse the lower bone; center rings blend gently.
      const local=y-offset, cy=offset+local*(1-weight+weight*c),cz=local*weight*s+shift;
      for(let j=0;j<=segments;j++){
        const t=j/segments*TAU, f=1+fold*(.65*Math.cos(3*t+i*.9)+.35*Math.sin(5*t-i));
        const zz=Math.cos(t)*rz*f;
        p.setXYZ(i*(segments+1)+j,Math.sin(t)*rx*f,cy-sb*zz,cz+cb*zz);
      }
    }
    p.needsUpdate=true;target.computeVertexNormals();
    // Duplicate UV-seam vertices must have the same normal.
    const normals=target.attributes.normal;
    for(let i=0;i<n;i++){
      const a=i*(segments+1),b=a+segments;
      let nx=normals.getX(a)+normals.getX(b),ny=normals.getY(a)+normals.getY(b),nz=normals.getZ(a)+normals.getZ(b);
      const norm=Math.hypot(nx,ny,nz)||1;nx/=norm;ny/=norm;nz/=norm;
      normals.setXYZ(a,nx,ny,nz);normals.setXYZ(b,nx,ny,nz);
    }
    normals.needsUpdate=true;target.computeBoundingSphere();
  }
  update();
  return {geo,update};
}
