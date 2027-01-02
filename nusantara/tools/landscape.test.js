import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { applySections } from "../geography.js";
import { elevation } from "../relief.js";
import { castIndex, residents } from "../residents.js";
import { shopping, assignment } from "../commissions.js";
import { career } from "../career.js";

const raw = (name) =>
  gunzipSync(readFileSync("public/streets/" + name + ".bin"));
test("SRTM grid places Merapi and Merbabu above the plain in the correct direction", () => {
  const bytes = raw("relief"),
    grid = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
  assert.equal(grid.length, 601 * 601);
  const h = (lon, lat) =>
    elevation(grid, (lon - 110.2177) * 110340, (-7.477 - lat) * 110600);
  assert.ok(h(110.446, -7.54) > 2600);
  assert.ok(h(110.44, -7.455) > 2900);
  assert.ok(h(110.367, -7.782) < 200);
  assert.equal(elevation(grid, 1e7, 0), 0);
});
test("all road width overrides belong to matching mapped ways, preserve explicit widths and are idempotent", () => {
  const changes = JSON.parse(raw("sections"));
  let n = 0;
  for (const [key, patch] of Object.entries(changes)) {
    const tile = JSON.parse(raw(key));
    for (const [i, id, width] of patch) {
      const l = tile.lines[i];
      assert.equal(l[4], "road");
      assert.equal(l[10], id);
      assert.ok(width > l[5] && width - l[5] <= 2.401);
      assert.ok(!l[9].width);
      assert.ok(!["footway", "path", "steps", "service"].includes(l[7]));
      n++;
    }
    applySections(tile, patch);
    applySections(tile, patch);
    for (const [i, , width] of patch) assert.equal(tile.lines[i][5], width);
    if (key === "0_0")
      assert.ok(
        tile.lines.some(
          (l) => l[6] === "Jalan Alun Alun Barat" && l[5] === 8.6,
        ),
      );
  }
  const manifest = JSON.parse(readFileSync("public/map/index.json"));
  assert.equal(n, manifest.places.Temanggung ? 35574 : 32495);
});
test("different neighbourhoods and spawn cycles rotate the cast without duplicates", () => {
  assert.equal(new Set(residents.map((r) => r[1])).size, 12);
  const seen = new Set();
  for (let cycle = 0; cycle < 3; cycle++) {
    const group = new Set(
      Array.from({ length: 4 }, (_, i) => castIndex(i, 0, 0, cycle)),
    );
    assert.equal(group.size, 4);
    for (const c of group) seen.add(c);
  }
  assert.equal(seen.size, 12);
  assert.notEqual(castIndex(0, 0, 0), castIndex(0, 330, 0));
});
test("six different lists allow any order, reject duplicate pickups and keep base pay after timeout", () => {
  const stalls = Array.from({ length: 10 }, (_, i) => ({
    name: "Stall " + i,
    x: i,
    z: 0,
  }));
  const lists = new Set();
  for (let i = 0; i < 6; i++) {
    const j = shopping(stalls, i);
    const order = [...j.items].reverse();
    lists.add(order.join());
    assert.equal(order.length, 3);
    assert.equal(j.collect("random"), false);
    if (i % 2) j.advance(56);
    for (const item of order) {
      assert.ok(j.collect(item));
      assert.equal(j.collect(item), false);
    }
    assert.equal(j.closest(0, 0, stalls), j.client);
    assert.equal(j.pay, i % 2 ? 38000 : 45000);
  }
  assert.equal(lists.size, 6);
});
test("three photo assignments check position, direction and light before advancing", () => {
  const names = new Set();
  const history = career(null);
  for (let i = 0; i < 3; i++) {
    const job = assignment(i);
    for (const s of [...job.shots]) {
      names.add(s.name);
      const n = job.shots.length;
      job.shoot(null, s.night, s.yaw);
      job.shoot(s, !s.night, s.yaw);
      job.shoot(s, s.night, s.yaw + Math.PI);
      assert.equal(job.shots.length, n);
      job.shoot(s, s.night, s.yaw);
      assert.equal(job.shots.length, n - 1);
    }
    history.reward(job);
  }
  assert.equal(names.size, 9);
  assert.equal(history.completed.report, 3);
  assert.equal(history.total, 8);
});
