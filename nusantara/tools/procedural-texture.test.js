import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {surfaceProfiles,surfaceHeight,buildSurfacePixels,surfaceTexture,applyProceduralSurface} from "../procedural-texture.js";
test("all procedural material classes are deterministic, periodic and distinct",()=>{
 const fingerprints=new Set();
 for(const kind of Object.keys(surfaceProfiles)){
 const a=buildSurfacePixels(kind,32),b=buildSurfacePixels(kind,32);
 assert.deepEqual(a,b);assert.equal(a.data.length,32*32*4);
 assert.ok(Math.max(...a.data.filter((_,i)=>i%4===0))-Math.min(...a.data.filter((_,i)=>i%4===0))>10);
 assert.ok(Math.abs(surfaceHeight(kind,.13,.77)-surfaceHeight(kind,1.13,-.23))<1e-10);
 assert.ok(a.normal.filter((_,i)=>i%4===2).every(v=>v>=128));
 fingerprints.add(a.data.join(","));
 }
 assert.equal(fingerprints.size,Object.keys(surfaceProfiles).length);
});
test("textures cache correctly and generate filtered mipmaps",()=>{
 const a=surfaceTexture("wood"); assert.equal(a,surfaceTexture("wood"));
 assert.notEqual(a,surfaceTexture("stone"));
 assert.equal(a.albedo.wrapS,T.RepeatWrapping);
 assert.equal(a.albedo.minFilter,T.LinearMipmapLinearFilter);
 assert.equal(a.albedo.generateMipmaps,true);
});
test("shader patches preserve original effects and use stable program keys",()=>{
 const mat=new T.MeshLambertMaterial();let called=false;
 mat.onBeforeCompile=s=>{called=true;s.fragmentShader+="\n// wet effect"};
 applyProceduralSurface(mat,"road");
 const shader={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <color_fragment>"};
 mat.onBeforeCompile(shader);
 assert.ok(called);assert.ok(shader.fragmentShader.includes("wet effect"));
 assert.ok(shader.fragmentShader.includes("procDetail"));assert.ok(shader.vertexShader.includes("procPos=position"));
 assert.ok(mat.customProgramCacheKey().includes("procedural:road"));
 const fn=mat.onBeforeCompile;applyProceduralSurface(mat,"road");assert.equal(mat.onBeforeCompile,fn);
});
