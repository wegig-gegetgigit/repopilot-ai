"""Prepare gameplay-only setbacks, widened carriageways and directed GPS graph.
Run after streets.py on the original tiles. Keep survey data in the PBF and GLBs.
"""

import gzip
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import shapely as sh

root = Path("public/streets")
raw = Path(sys.argv[1]) if len(sys.argv) > 1 else root
tiles = json.loads(Path("public/map/index.json").read_text())["tiles"]
limits = {
    "motorway": 13,
    "trunk": 12,
    "primary": 11.5,
    "secondary": 10.5,
    "tertiary": 8,
    "residential": 5.6,
    "unclassified": 5.4,
    "trunk_link": 6,
    "primary_link": 6,
}
nodes = {}
graph = defaultdict(dict)
segments = []
radii = []
stats = Counter()
files = [Path(t["file"]).stem + ".bin" for t in tiles]


def load(f):
    return json.loads(gzip.decompress((raw / f).read_bytes()))


def road(line):
    a, b, u, v, _, width, name, kind, _, tags, _ = line
    if kind in limits and "Alun Alun" not in name:
        default = limits[kind]
        if tags.get("oneway") in ("yes", "1", "-1"):
            default = min(default, 7.5)
        if abs(a) < 4500 and -2500 < b < 5200 and kind == "residential":
            default = 6.1
        width = max(width, default)
    return width


def drive(line):
    return (
        line[4] == "road"
        and line[7]
        not in {
            "footway",
            "pedestrian",
            "steps",
            "cycleway",
            "construction",
            "path",
            "bridleway",
            "proposed",
            "corridor",
            "platform",
            "raceway",
        }
        and line[5] >= 2.5
    )


for f in files:
    for line in load(f)["lines"]:
        if not drive(line):
            continue
        a, b, u, v, _, w, name, kind, _, tags, _ = line
        width = road(line)
        if width > w:
            stats["widened"] += 1
        if tags.get("tunnel") not in {"yes", "building_passage"}:
            segments.append(((a, b), (u, v)))
            radii.append(width * 0.5 + (1.28 if width >= 6 else 0.53))
        i = nodes.setdefault((a, b), len(nodes))
        j = nodes.setdefault((u, v), len(nodes))
        cost = round(100 * max(1, min(2.4, 7 / width)))
        if tags.get("oneway") != "-1":
            graph[i][j] = cost
        if tags.get("oneway") not in ("yes", "1", "true"):
            graph[j][i] = cost
xy = np.array(list(nodes), float)
starts = [0]
arcs = []
for i in range(len(nodes)):
    arcs.extend(graph[i].items())
    starts.append(len(arcs))
with gzip.GzipFile(root / "network.bin", "wb", mtime=0) as out:
    for arr in [[len(nodes), len(arcs)], np.rint(xy * 10), starts, arcs]:
        out.write(np.asarray(arr, dtype="<i4").tobytes())
del graph, nodes, xy, arcs
print(stats, len(segments), flush=True)
roads = sh.buffer(sh.linestrings(segments), np.array(radii), quad_segs=4)
tree = sh.STRtree(roads)
for idx, f in enumerate(files):
    data = load(f)
    for line in data["lines"]:
        if drive(line):
            line[5] = road(line)
    kept = []
    for item in data["buildings"]:
        ring = item[3]
        poly = sh.Polygon(ring)
        ids = tree.query(poly, predicate="intersects")
        if not len(ids):
            kept.append(item)
            continue
        if not poly.is_valid:
            poly = poly.buffer(0)
        rest = poly.difference(sh.union_all(roads[ids]))
        choices = [
            p
            for p in sh.get_parts(rest)
            if p.geom_type == "Polygon" and p.area >= 4 and not p.interiors
        ]
        if not choices:
            stats["omitted"] += 1
            continue
        shape = max(choices, key=lambda p: p.area)
        item[3] = [[round(a, 2), round(b, 2)] for a, b in list(shape.exterior.coords)[:-1]]
        if len(set(map(tuple, item[3]))) < 3:
            stats["omitted"] += 1
            continue
        stats["trimmed"] += 1
        if item[5] in (702065456, 366902112, 530271353):
            print("Landmark", item[5], shape.area / poly.area, flush=True)
        kept.append(item)
    data["buildings"] = kept
    (root / f).write_bytes(
        gzip.compress(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode(),
            compresslevel=6,
            mtime=0,
        )
    )
    if idx % 50 == 0:
        print(idx, stats, flush=True)
totals = json.loads((raw / "stats.json").read_text())
totals["buildings"] -= stats["omitted"]
(root / "stats.json").write_text(json.dumps(totals, indent=2))
(root / "clearances.json").write_text(json.dumps(stats, indent=2))
print(stats, flush=True)
