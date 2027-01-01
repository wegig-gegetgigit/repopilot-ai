"""Bake SRTM relief and road cross sections without changing the survey tiles."""

import gzip
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

import numpy as np
import shapely as sh

root = Path("public/streets")
tiles = [
    Path(t["file"]).stem for t in json.loads(Path("public/map/index.json").read_text())["tiles"]
]


def load(tile):
    return json.loads(gzip.decompress((root / (tile + ".bin")).read_bytes()))


def relief(path):
    # S08E110, north to south, 1 arc second. Sample a 6 arc second grid.
    heights = np.frombuffer(gzip.decompress(path.read_bytes()), ">i2").reshape(3601, 3601)
    grid = heights[::6, ::6].astype("<i2").clip(0, 4000)
    (root / "relief.bin").write_bytes(gzip.compress(grid.tobytes(), mtime=0))
    print("Relief", grid.shape, grid.max(), flush=True)


def target(line):
    a, b, _, _, _, old, name, kind, surface, tags, _ = line
    if kind not in {
        "motorway",
        "primary",
        "trunk",
        "secondary",
        "tertiary",
        "residential",
        "unclassified",
    }:
        return old
    if surface not in ("", "asphalt", "paved") or tags.get("tunnel") or tags.get("bridge"):
        return old
    if tags.get("width"):
        # Explicit widths are already used by the source conversion. Don't add shoulders.
        return old
    one = tags.get("oneway") in ("-1", "yes", "1", "true")
    lanes = int(tags["lanes"]) if re.fullmatch("[1-6]", tags.get("lanes", "")) else 0
    if lanes == 1 or tags.get("junction") == "roundabout":
        return old
    if "Alun Alun" in name:
        return 8.6
    if kind in ("residential", "unclassified"):
        return 7 if name.startswith("Jalan ") and old >= 5.4 and not one else old
    if one:
        return min(old + 1.6, max(8.8, lanes * 3.5 + 1.4))
    pad = {"tertiary": 9.4, "secondary": 12, "primary": 13.5, "trunk": 14, "motorway": 15}
    return min(old + 2.4, max(pad[kind], lanes * 3.5 + 1.4))


def roads():
    # A single spatial index also covers walls across tile seams.
    polygons = [sh.Polygon(b[3]) for tile in tiles for b in load(tile)["buildings"]]
    tree = sh.STRtree(polygons)
    changes = {}
    counts = Counter()
    for tile in tiles:
        data = load(tile)
        patch = []
        for i, line in enumerate(data["lines"]):
            if line[4] != "road":
                continue
            a, b, u, v, _, old, name, kind, _, tags, osm = line
            width = target(line)
            if width <= old:
                continue
            segment = sh.LineString([(a, b), (u, v)])
            # Preserve at least 90 cm beside the asphalt, including at end caps.
            ids = tree.query(segment, predicate="dwithin", distance=width / 2 + 0.9)
            if len(ids):
                width = min(width, 2 * (min(segment.distance(polygons[j]) for j in ids) - 0.9))
            width = math.floor(width * 10 + 1e-6) / 10
            if width < old + 0.19:
                continue
            counts[kind] += 1
            if tile == "0_0" and name == "Jalan Alun Alun Barat":
                print(name, a, b, old, width)
            patch.append([i, osm, width])
        if patch:
            changes[tile] = patch
    out = json.dumps(changes, separators=(",", ":")).encode()
    (root / "sections.bin").write_bytes(gzip.compress(out, mtime=0))
    print(len(changes), sum(counts.values()), counts, flush=True)


if __name__ == "__main__":
    relief(Path(sys.argv[1]))
    roads()
