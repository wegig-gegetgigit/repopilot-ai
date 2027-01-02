"""Build meter-scale GLB tiles from a Java subextract and SRTM HGT."""

import argparse
import gzip
import json
from collections import defaultdict
from pathlib import Path

import mapbox_earcut
import numpy as np
import osmium
import trimesh

from expansion_plan import plan

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("pbf", type=Path)
parser.add_argument("elevation", type=Path, help="S08E110.hgt.gz")
parser.add_argument("out", type=Path)
parser.add_argument("boundary", type=Path, nargs="?")
parser.add_argument("--extend", type=Path, help="Route JSON; extend a staged copy of an existing map")
args = parser.parse_args()
out = args.out
out.mkdir(parents=True, exist_ok=True)
dem = np.frombuffer(gzip.open(args.elevation).read(), ">i2").reshape(3601, 3601)
# Local equirectangular coordinates, north is -Z.
lon, lat = 110.2177, -7.477
sx, sz = 110340, 110600
size = 2000
route = [
    ("Magelang", 110.2177, -7.477),
    ("Mertoyudan", 110.227, -7.519),
    ("Blondo", 110.239, -7.553),
    ("Muntilan", 110.292, -7.582),
    ("Salam", 110.323, -7.628),
    ("Tempel", 110.328, -7.65),
    ("Sleman", 110.346, -7.706),
    ("Jombor", 110.362, -7.747),
    ("Tugu Jogja", 110.367, -7.782),
    ("Malioboro", 110.366, -7.793),
    ("Keraton", 110.364, -7.806),
]
places = {n: [round((x - lon) * sx), round((lat - y) * sz)] for n, x, y in route}
cells = set()
points = list(places.values())
for a, b in zip(points, points[1:], strict=False):
    for x, z in np.linspace(a, b, 100):
        i, j = round(x / size), round(z / size)
        cells.update((i + p, j + q) for p in (-1, 0, 1) for q in (-1, 0, 1))
# Western spur to the temple grounds via Mendut.
places["Borobudur"] = [-1534, 14474]
cells.update((i, j) for i in range(-2, 4) for j in range(6, 9))
# Optional fourth argument is the exported OSM administrative boundary.
border = []
if args.boundary and not args.extend:
    from shapely.affinity import affine_transform
    from shapely.geometry import box, shape

    records = json.loads(args.boundary.read_text())["features"]
    region = next(
        shape(f["geometry"]) for f in records if f["properties"].get("wikidata") == "Q10621"
    )
    region = affine_transform(region, [sx, 0, 0, -sz, -lon * sx, lat * sz])
    assert region.is_valid
    for i in range(-12, 16):
        for j in range(-11, 16):
            if region.intersects(
                box(i * size - 1000, j * size - 1000, i * size + 1000, j * size + 1000)
            ):
                cells.add((i, j))
    for polygon in getattr(region, "geoms", [region]):
        border.append([[round(x), round(z)] for x, z in polygon.simplify(30).exterior.coords])
    print("Coverage:", len(cells), flush=True)
base = None
if args.extend:
    if args.boundary:
        parser.error("An extension retains the existing administrative boundary")
    base = json.loads((out / "index.json").read_text())
    if any(not (out / tile["file"]).is_file() for tile in base["tiles"]):
        parser.error("Use a complete staged copy of the existing map")
    extension = plan(base, json.loads(args.extend.read_text()))
    cells = {tuple(cell) for cell in extension["new_cells"]}
    places = {**base["places"], **extension["places"]}
    border = base.get("border", [])
    if not cells:
        parser.error("The extension adds no new cells")
    print("Extension:", len(cells), "new cells;", extension["total_tiles"], "total", flush=True)
data = defaultdict(list)
widths = {
    "motorway": 10,
    "trunk": 9,
    "primary": 8,
    "secondary": 7,
    "tertiary": 6,
    "residential": 4,
    "service": 3,
    "footway": 1.5,
    "path": 1.5,
    "track": 2,
}
stream = (
    osmium.FileProcessor(str(args.pbf))
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    .with_filter(osmium.filter.KeyFilter("highway", "building", "waterway", "railway"))
)
for way in stream:
    t = way.tags
    if len(way.nodes) < 2:
        continue
    first = way.nodes[0]
    key = (round((first.lon - lon) * sx / size), round((lat - first.lat) * sz / size))
    if "building" in t:
        if key not in cells or not way.is_closed() or len(way.nodes) < 4:
            continue
        kind = "building"
        try:
            value = float(t.get("height") or 3.3 * float(t.get("building:levels", "1")))
        except ValueError:
            value = 3.3
        value = min(200, max(2, value))
    elif "highway" in t:
        kind = "road"
        value = widths.get(t["highway"], 4)
    elif "waterway" in t:
        kind = "water"
        value = 12 if t["waterway"] == "river" else 2
    elif t.get("railway") in ("rail", "light_rail"):
        kind = "rail"
        value = 2
    else:
        continue
    pts = [((n.lon - lon) * sx, (lat - n.lat) * sz) for n in way.nodes]
    if kind == "building":
        data[key].append((kind, value, pts[:-1]))
    else:
        for a, b in zip(pts, pts[1:], strict=False):
            key = (round((a[0] + b[0]) / 2 / size), round((a[1] + b[1]) / 2 / size))
            if key in cells:
                data[key].append((kind, value, [a, b]))
print("tiles", len(cells), "features", sum(map(len, data.values())), flush=True)


def elevation(x, z):
    u = (lon + x / sx - 110) * 3600
    v = (-7 - lat + z / sz) * 3600
    i, j = u.astype(int), v.astype(int)
    a, b = u - i, v - j
    return (1 - b) * ((1 - a) * dem[j, i] + a * dem[j, i + 1]) + b * (
        (1 - a) * dem[j + 1, i] + a * dem[j + 1, i + 1]
    )


colors = {
    "terrain": [116, 158, 95],
    "building": [224, 181, 134],
    "road": [68, 76, 83],
    "water": [65, 153, 202],
    "rail": [85, 65, 54],
}
tiles = list(base["tiles"]) if base else []
for i, j in sorted(cells):
    x0, z0 = i * size, j * size
    scene = trimesh.Scene()

    def mesh(name, vertices, faces, scene=scene):
        m = trimesh.Trimesh(vertices, faces, process=False)
        m.visual.vertex_colors = colors[name] + [255]
        scene.add_geometry(m, node_name=name, geom_name=name)

    grid = np.linspace(-1000, 1000, 81)
    X, Z = np.meshgrid(grid, grid)
    Y = elevation(X + x0, Z + z0)
    idx = np.arange(81**2).reshape(81, 81)[:-1, :-1].reshape(-1, 1)
    mesh(
        "terrain",
        np.stack([X, Y, Z], axis=-1).reshape(-1, 3),
        np.vstack([idx + [0, 81, 1], idx + [1, 81, 82]]),
    )

    def ground(x, z, Y=Y, x0=x0, z0=z0):
        u, v = (x + 1000) / 25, (z + 1000) / 25
        a, b = np.clip(u.astype(int), 0, 79), np.clip(v.astype(int), 0, 79)
        f, g = u - a, v - b
        return np.where(
            (u < 0) | (u > 80) | (v < 0) | (v > 80),
            elevation(x + x0, z + z0),
            Y[b, a] * (1 - f - g)
            + Y[b, a + 1] * f
            + Y[b + 1, a] * g
            + np.maximum(f + g - 1, 0) * (Y[b, a] + Y[b + 1, a + 1] - Y[b, a + 1] - Y[b + 1, a]),
        )

    vertices = defaultdict(list)
    faces = defaultdict(list)
    counts = defaultdict(int)
    for kind, w, pts in data[i, j]:
        vs, fs = vertices[kind], faces[kind]
        offset = len(vs)
        if kind == "building":
            ring = np.asarray(pts) - [x0, z0]
            if (
                np.sum(ring[:, 0] * np.roll(ring[:, 1], -1) - ring[:, 1] * np.roll(ring[:, 0], -1))
                < 0
            ):
                ring = ring[::-1].copy()
            n = len(ring)
            tris = mapbox_earcut.triangulate_float64(ring, np.array([n], np.uint32)).reshape(-1, 3)
            if not len(tris):
                continue
            vs.extend((x, 0, z) for x, z in ring)
            vs.extend((x, w, z) for x, z in ring)
            fs.extend(tris[:, ::-1].astype(int) + offset + n)
            for k in range(n):
                a, b = k + offset, (k + 1) % n + offset
                fs.extend([(a, a + n, b), (b, a + n, b + n)])
        else:
            (x, z), (u, v) = pts
            length = np.hypot(u - x, v - z)
            if length < 0.01:
                continue
            dx, dz = (v - z) * w / (2 * length), (x - u) * w / (2 * length)
            steps = int(length / 6) + 1
            for k in range(steps + 1):
                a, b = x - x0 + (u - x) * k / steps, z - z0 + (v - z) * k / steps
                y = {"water": 0.12, "road": 0.24, "rail": 0.32}[kind]
                vs.extend([(a + dx, y, b + dz), (a - dx, y, b - dz)])
                if k:
                    h = offset + 2 * k
                    fs.extend([(h - 2, h - 1, h), (h, h - 1, h + 1)])
        counts[kind] += 1
    for kind, vs in vertices.items():
        if not vs:
            continue
        xyz = np.array(vs, float)
        xyz[:, 1] += ground(xyz[:, 0], xyz[:, 2])
        mesh(kind, xyz, faces[kind])
    filename = f"{i}_{j}.glb"
    blob = scene.export(file_type="glb")
    (out / filename).write_bytes(blob)
    tiles.append(dict(file=filename, x=x0, z=z0, bytes=len(blob), counts=counts))
heights = dict(base["heights"]) if base else {}
for n, (x, z) in places.items():
    if n not in heights:
        heights[n] = round(float(elevation(np.array(x), np.array(z))), 1)
manifest = dict(base) if base else {}
manifest.update(
    origin=[lon, lat],
    metersPerDegree=[sx, sz],
    size=size,
    places=places,
    border=border,
    heights=heights,
    tiles=tiles,
    credit="© OpenStreetMap contributors (ODbL), SRTM via AWS Terrain Tiles",
)
# The old manifest remains authoritative until every new GLB has been written.
temporary = out / "index.json.tmp"
temporary.write_text(json.dumps(manifest, indent=1))
temporary.replace(out / "index.json")
