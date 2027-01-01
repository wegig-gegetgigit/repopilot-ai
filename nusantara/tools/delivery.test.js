import test from "node:test";
import assert from "node:assert/strict";
import { deliveryJob, cargoArrival } from "../delivery.js";
import { career } from "../career.js";

test("Temanggung cargo is only created with a valid actual map destination", () => {
  assert.equal(deliveryJob("cargo-temanggung", {}), null);
  assert.equal(deliveryJob("cargo-temanggung", { Temanggung: [NaN, 3] }), null);
  const pos = [-4653, -17728];
  const job = deliveryJob("cargo-temanggung", { Temanggung: pos });
  assert.deepEqual(job.points, [pos]); job.points[0][0] = 0; assert.equal(pos[0], -4653);
  assert.equal(job.pay, 210000);
});
test("long-distance delivery requires a stopped van near destination, not a foot or bike arrival", () => {
  const j = deliveryJob("cargo-temanggung", { Temanggung: [-4653, -17728] });
  for (const [d,ride,speed,vehicle,wanted] of [[20,true,0,"van",false],[0,false,0,null,false],[0,true,1,"van",false],[0,true,0,"bike",false],[0,true,0,"van",true]])
    assert.equal(cargoArrival(j,d,ride,speed,vehicle,wanted), false);
  assert.equal(cargoArrival(j,19,true,0.5,"van",false),true);
});
test("locked original map retains eight activities; expansion enables ninth and persists reward", () => {
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  let c=career(storage); const j=deliveryJob("cargo-temanggung",{Temanggung:[-4653,-17728]});
  assert.equal(c.total,8);c.reward(j);assert.equal(c.cash,20000);
  c.enableCargoTemanggung(true);assert.equal(c.total,9);c.reward(j);assert.equal(c.cash,230000);
  c=career(storage);assert.equal(c.cash,230000);assert.equal(c.total,8);c.enableCargoTemanggung(true);
  assert.equal(c.completed["cargo-temanggung"],1);assert.equal(c.cleared,1);
});
