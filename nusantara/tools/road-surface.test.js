import test from "node:test";
import assert from "node:assert/strict";
import {createRoadIndex,createRoadHeight,safeRoadside,roadChains} from "../road-surface.js";
const road=(a,b,u,v,w=6,id=1)=>[a,b,u,v,"road",w,"Test","residential","asphalt",{},id];
test("road envelope uses every road width at junctions, not just closest centreline",()=>{
 const rs=[road(-20,0,20,0,12,1),road(2,-20,2,20,4,2)];
 const index=createRoadIndex(rs);
 assert.ok(index.clearance(0,4)<0);
 const p=safeRoadside(index,0,0,{maxShift:12,margin:.6});
 assert.ok(p&&index.clearance(p.x,p.z)>=.6);
 assert.equal(safeRoadside(index,0,0,{maxShift:1}),null);
 assert.equal(safeRoadside(index,0,0,{blocked:()=>true}),null);
});
test("road shoulder anchor preserves safe mapped points and skips blocked locations",()=>{
 const index=createRoadIndex([road(0,-20,0,20,8)]);
 assert.deepEqual(safeRoadside(index,6,0),{x:6,z:0,moved:false});
 const p=safeRoadside(index,0,0,{blocked:(x)=>x>0});
 assert.ok(p.x<0&&index.clearance(p.x,p.z)>=.42);
});
test("graded surface smooths lateral slope, blends back into original terrain and is continuous",()=>{
 const index=createRoadIndex([road(-30,0,30,0,8)]);
 const raw=(x,z)=>100+.08*x+.1*z+.12*Math.sin(x*.2);
 const h=createRoadHeight(index,raw);
 assert.ok(Math.abs(h(0,3)-h(0,-3))<.08);
 assert.equal(h(0,12),raw(0,12));
 for(let x=-20;x<20;x+=.1)assert.ok(Math.abs(h(x+.001,0)-h(x,0))<.01);
});
test("road chains connect contiguous OSM segments without linking different ways",()=>{
 const s=[road(0,0,10,0,6,1),road(10,0,10,10,6,1),road(10,0,20,0,6,2)];
 const chains=roadChains(s);
 assert.equal(chains.length,2);
 assert.equal(chains.find(c=>c.line[10]===1).points.length,3);
 assert.equal(chains.flatMap(c=>c.segments).length,3);
});
