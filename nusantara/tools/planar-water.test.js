import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {selectReflectiveWater,addPlanarWater} from "../planar-water.js";
const ring=[[0,0],[8,0],[8,8],[0,8],[0,0]];
test("flat mapped water can reflect but roads, steep polygons and low-power mode are excluded",()=>{
 const map={areas:[[7,"swimming_pool",ring]],height:()=>100,valid:()=>true,lines:[]};
 assert.equal(selectReflectiveWater(map,4,4).id,7);
 assert.equal(selectReflectiveWater({...map,height:(x,z)=>x+z},4,4),null);
 assert.equal(selectReflectiveWater({...map,lines:[[-10,4,20,4,"road",6]]},4,4),null);
 const root=new T.Group();
 assert.equal(addPlanarWater(root,map,4,4,"eco",{value:0}),null);
 const ref=addPlanarWater(root,map,4,4,"balanced",{value:0});
 assert.ok(ref.isReflector);assert.equal(ref.getRenderTarget().width,320);assert.equal(ref.userData.waterId,7);
 assert.ok(Math.abs(ref.position.y-100.028)<1e-8);ref.dispose();
});
