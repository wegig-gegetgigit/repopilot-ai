"""Build compact vector tiles for the playable map, sharing elevations with Atlas."""

import csv
import gzip
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

import osmium
import trimesh

root = Path("public/map")
out = Path("public/streets")
out.mkdir(exist_ok=True)
manifest = json.loads((root / "index.json").read_text())
W = manifest["size"]


def key(x, z):
    return f"{math.floor(x / W + 0.5)}_{math.floor(z / W + 0.5)}"


tiles = {}
for tile in manifest["tiles"]:
    path = root / tile["file"]
    y = trimesh.load_scene(path, process=False).geometry["terrain"].vertices[:, 1]
    assert len(y) == 81**2
    tiles[path.stem] = dict(
        y=(y * 100).round().astype(int).tolist(), buildings=[], lines=[], areas=[], objects=[]
    )


def project(n):
    return (round((n.lon - 110.2177) * 110340, 1), round((-7.477 - n.lat) * 110600, 1))


def number(value, default):
    m = re.match(r"^([0-9]+(?:[.][0-9]+)?)\s*m?$", str(value))
    return float(m[1]) if m else default


# Store sparse attributes without making up any missing address or survey data.
house_fields = (
    "building:levels roof:shape roof:height roof:orientation roof:material "
    "roof:colour building:colour building:material addr:housenumber "
    "addr:street shop amenity historic religion"
).split()
street_fields = (
    "lanes oneway junction bridge tunnel sidewalk sidewalk:left sidewalk:right "
    "cycleway maxspeed lit ref barrier height width smoothness lane_markings "
    "lanes:forward lanes:backward shoulder"
).split()
coverage = Counter()


def details(tags, fields):
    values = {k: tags[k] for k in fields if k in tags}
    coverage.update(values.keys())
    return values


widths = dict(
    motorway=11,
    trunk=10,
    primary=9,
    secondary=8,
    tertiary=6,
    residential=4.5,
    service=3,
    footway=1.6,
    path=1.5,
    track=2,
    steps=1.5,
    pedestrian=4,
    living_street=4,
    cycleway=2,
    unclassified=4,
    primary_link=5,
    trunk_link=6,
    secondary_link=5,
)
stream = (
    osmium.FileProcessor(sys.argv[1])
    .with_locations()
    .with_filter(
        osmium.filter.KeyFilter(
            "highway",
            "building",
            "waterway",
            "railway",
            "barrier",
            "landuse",
            "leisure",
            "natural",
            "power",
            "amenity",
            "man_made",
            "tourism",
            "crossing",
            "entrance",
        )
    )
)
for f in stream:
    t = f.tags
    if f.is_node():
        x, z = project(f)
        tile = tiles.get(key(x, z))
        if not tile:
            continue
        if t.get("entrance") and t["entrance"] != "no":
            tile["objects"].append([x, z, "entrance", t["entrance"]])
        for k in ["highway", "natural", "power", "amenity", "man_made", "tourism", "barrier"]:
            if t.get(k) in {
                "tree",
                "street_lamp",
                "bench",
                "bus_stop",
                "traffic_signals",
                "crossing",
                "tower",
                "water_tower",
                "pole",
                "bollard",
                "gate",
                "waste_basket",
                "viewpoint",
                "fountain",
                "stop",
                "give_way",
                "bicycle_parking",
                "shelter",
                "fire_hydrant",
            }:
                tile["objects"].append([x, z, t[k], t.get("name", "")])
                break
        continue
    if not f.is_way() or len(f.nodes) < 2:
        continue
    pts = [project(n) for n in f.nodes if n.location.valid()]
    if not pts:
        continue
    tile = tiles.get(key(*pts[0]))
    if "building" in t:
        if tile and f.is_closed() and len(pts) >= 4:
            height = number(t.get("height"), 3.3 * number(t.get("building:levels"), 1))
            tile["buildings"].append(
                [
                    round(min(200, max(2, height)), 1),
                    t["building"],
                    t.get("name", ""),
                    pts[:-1],
                    details(t, house_fields),
                    f.id,
                ]
            )
        continue
    if "highway" in t:
        kind = "road"
        default = widths.get(t["highway"], 4)
        lanes = number(t.get("lanes"), 0)
        if 1 <= lanes <= 8:
            default = lanes * 3.15 + 0.55
        elif t.get("oneway") in {"yes", "1", "-1"}:
            default = min(6.8, default)
    elif "waterway" in t:
        kind = "water"
        default = 12 if t["waterway"] == "river" else 2
    elif t.get("railway") in ("rail", "light_rail"):
        kind = "rail"
        default = 2
    elif "barrier" in t:
        kind = "barrier"
        default = 0.18
    elif "power" in t:
        kind = "power"
        default = 0.05
    else:
        area = t.get("natural") or t.get("landuse") or t.get("leisure")
        if t.get("amenity") == "parking":
            area = "parking"
        if area and f.is_closed() and len(pts) >= 4:
            xs, zs = zip(*pts, strict=True)
            for i in range(math.floor(min(xs) / W + 0.5), math.floor(max(xs) / W + 0.5) + 1):
                for j in range(math.floor(min(zs) / W + 0.5), math.floor(max(zs) / W + 0.5) + 1):
                    cell = tiles.get(f"{i}_{j}")
                    if cell:
                        cell["areas"].append([f.id, area, pts[:-1]])
        continue
    width = min(45, max(0.05, number(t.get("width"), default)))
    name = t.get("name", "")
    attrs = details(t, street_fields)
    for a, b in zip(pts, pts[1:], strict=False):
        tile = tiles.get(key((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
        if tile and a != b:
            tile["lines"].append(
                [*a, *b, kind, width, name, t.get("highway", ""), t.get("surface", ""), attrs, f.id]
            )


def save(name, data):
    (out / name).write_bytes(
        gzip.compress(
            json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode(),
            compresslevel=6,
            mtime=0,
        )
    )


stats = Counter()
for name, tile in tiles.items():
    save(name + ".bin", tile)
    stats.update(line[4] for line in tile["lines"])
    stats.update(obj[2] for obj in tile["objects"])
    stats["buildings"] += len(tile["buildings"])
with open(sys.argv[2], encoding="utf-8-sig") as f:
    rows = list(csv.DictReader(f))
save("places.bin", rows)
stats["places"] = len(rows)
stats["areas"] = len({a[0] for v in tiles.values() for a in v["areas"]})
print(stats, coverage)
(out / "attributes.json").write_text(json.dumps(coverage, indent=2))
(out / "stats.json").write_text(json.dumps(stats, indent=2))
