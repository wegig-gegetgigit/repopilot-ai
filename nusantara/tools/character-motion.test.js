import test from "node:test";import assert from "node:assert/strict";
import {bendTube,gaitFoot,solveLeg,groundedHip,UPPER_LEG,LOWER_LEG} from "../character-motion.js";
test("stance ankle stays at ground and swing clears the ground",()=>{
  for(const m of [.01,.3,.65,1])for(const r of [0,1])for(const side of [-1,1]){
    let ground=0,air=0;
    for(let i=0;i<128;i++){
      const f=gaitFoot(i*Math.PI/64,side,m,r);
      if(f.stance){assert.equal(f.lift,0);ground++}else{assert.ok(f.lift>=0);air++}
    }assert.ok(ground&&air);
  }
});
test("foot phases alternate, continuous cycle and no idle stride",()=>{
  for(let i=0;i<64;i++){
    const t=i*Math.PI/32,a=gaitFoot(t,1,.7,0),b=gaitFoot(t+Math.PI,-1,.7,0);
    assert.ok(Math.abs(a.z-b.z)<1e-10);
    assert.ok(Math.abs(a.lift-b.lift)<1e-10);
    assert.equal(gaitFoot(t,1,0,0).lift,0);
  }
  const a=gaitFoot(0,1,.7,0),b=gaitFoot(Math.PI*2-1e-7,1,.7,0);
  assert.ok(Math.abs(a.z-b.z)<1e-6);
});
test("leg IK reconstructs reachable ground targets and bends knees backward",()=>{
  for(const y of [-.5,-.62,-.75])for(const z of [-.25,0,.25]){
    const {hip,knee}=solveLeg(y,z);
    const yy=-UPPER_LEG*Math.cos(hip)-LOWER_LEG*Math.cos(hip+knee);
    const zz=-UPPER_LEG*Math.sin(hip)-LOWER_LEG*Math.sin(hip+knee);
    assert.ok(Math.abs(yy-y)<1e-9);assert.ok(Math.abs(zz-z)<1e-9);assert.ok(knee<=0);
  }
});
test("joint surface remains finite with continuous seam normals over motion extremes",()=>{
  const rings=[[.05,.07,.06,-.3,0],[-.25,.06,.06,-.3,.1],[-.3,.06,.06,-.3,.5],[-.35,.06,.06,-.3,.9],[-.55,.04,.04,-.3,1]];
  const {geo,update}=bendTube(rings,14);
  for(const angle of [-1.8,-1,-.5,0,.5,1,1.8]){
    update(angle);const p=geo.attributes.position,n=geo.attributes.normal;
    assert.equal(p.count,75);assert.equal(geo.index.count,4*14*6);
    assert.ok([...p.array,...n.array].every(Number.isFinite));
    for(let i=0;i<rings.length;i++)for(const k of ['X','Y','Z'])assert.ok(Math.abs(n['get'+k](15*i)-n['get'+k](15*i+14))<1e-6);
    assert.ok(geo.boundingSphere.radius>0);
  }geo.dispose();
});

test("pelvis compensates for stride length so a stance ankle stays reachable",()=>{for(let i=0;i<128;i++)for(const m of [0,.2,.65,1]){const t=i*Math.PI/64,r=m===1?1:0;const h=groundedHip(t,m,r,.89);for(const side of [-1,1]){const f=gaitFoot(t,side,m,r);assert.ok(Math.hypot(.079+f.lift-h,f.z)<=UPPER_LEG+LOWER_LEG-.002+1e-9)}}});
