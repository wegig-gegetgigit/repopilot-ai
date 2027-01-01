import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { roadNetwork } from "../gps.js";
import { contains, nearest } from "../geography.js";

const manifest = JSON.parse(readFileSync("public/map/index.json"));
const access = manifest.places.Temanggung;
const raw = (name) => gunzipSync(readFileSync("public/streets/" + name + ".bin"));

test("Temanggung expansion retains the original coordinate frame and road access", { skip: !access }, () => {
  assert.equal(manifest.tiles.length, 396);
  assert.deepEqual(manifest.districts.length, 21);
  assert.deepEqual(manifest.origin, [110.2177, -7.477]);
  assert.deepEqual(access, [-4653, -17728]);
  const [x, z] = access;
  const tile = JSON.parse(raw(Math.round(x / 2000) + "_" + Math.round(z / 2000)));
  const road = nearest(x, z, tile.lines, (l) => l[10] === 770740263);
  assert.ok(road && road.d < 1);
  assert.ok(tile.buildings.every((b) => !contains(x, z, b[3])));
});

test("Actual directed GPS connects Magelang and Temanggung in both directions", { skip: !access }, () => {
  const bytes = raw("network");
  const find = roadNetwork(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const [x, z] = access;
  const a = { x: -30, z: 52 }, b = { x, z };
  for (const [start, stop] of [[a,b], [b,a]]) {
    const path = find(start, stop);
    assert.ok(path.length > 100);
    assert.ok(path[0].remaining > Math.hypot(stop.x - start.x, stop.z - start.z) - 100);
    assert.ok(Math.hypot(path.at(-1).x - stop.x, path.at(-1).z - stop.z) < 12);
    assert.equal(path.at(-1).remaining, 0);
  }
});
