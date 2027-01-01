"""Plan OSM/SRTM map extension cells without modifying existing map data."""
import math
from pathlib import Path
import json

ORIGIN = (110.2177, -7.477)
METRES = (110340, 110600)
SIZE = 2000


def project(lon, lat):
    return [(lon - ORIGIN[0]) * METRES[0], (ORIGIN[1] - lat) * METRES[1]]


def corridor(points, radius=1):
    """Sample every <= one quarter tile to retain gaps between waypoints."""
    if len(points) < 2 or not isinstance(radius, int) or not 0 <= radius <= 3:
        raise ValueError("A route needs two or more points and a radius of 0–3 tiles")
    cells = set()
    for a, b in zip(points, points[1:]):
        steps = max(1, math.ceil(math.dist(a, b) / (SIZE / 4)))
        for k in range(steps + 1):
            x, z = (a[i] + (b[i] - a[i]) * k / steps for i in (0, 1))
            i, j = math.floor(x / SIZE + .5), math.floor(z / SIZE + .5)
            cells.update((i + u, j + v) for u in range(-radius, radius + 1)
                         for v in range(-radius, radius + 1))
    return cells


def within_dem(cell):
    """S08E110 only, including the full tile edges used by the converter."""
    x, z = (i * SIZE for i in cell)
    west = ORIGIN[0] + (x - SIZE / 2) / METRES[0]
    east = ORIGIN[0] + (x + SIZE / 2) / METRES[0]
    north = ORIGIN[1] - (z - SIZE / 2) / METRES[1]
    south = ORIGIN[1] - (z + SIZE / 2) / METRES[1]
    return 110 <= west < east < 111 and -8 < south < north <= -7


def plan(manifest, route):
    if tuple(manifest["origin"]) != ORIGIN or tuple(manifest["metersPerDegree"]) != METRES or manifest["size"] != SIZE:
        raise ValueError("Extension cannot change the existing coordinate frame")
    existing = {(t["x"] // SIZE, t["z"] // SIZE) for t in manifest["tiles"]}
    points = []
    names = {}
    seen = set()
    for stop in route["stops"]:
        name, ident = stop["name"], stop["osm_node"]
        lon, lat = stop["lon"], stop["lat"]
        if not name or name in seen or not isinstance(ident, int) or ident <= 0 or not all(math.isfinite(x) for x in (lon, lat)):
            raise ValueError("Each waypoint needs a unique name and a positive OSM node ID")
        seen.add(name)
        if name in manifest["places"]:
            # Preserve the existing access point rather than move a saved destination.
            point = tuple(manifest["places"][name])
        else:
            point = tuple(round(i) for i in project(lon, lat))
            access = stop.get("access")
            if access:
                snapped = (access["x"], access["z"])
                way = access["osm_way"]
                if not isinstance(way, int) or way <= 0 or not all(math.isfinite(i) for i in snapped) or math.dist(point, snapped) > 100:
                    raise ValueError("Access point must identify a nearby mapped road within 100 m")
                point = snapped
            names[name] = list(point)
        points.append(point)
    selection = corridor(points, route.get("radius", 1))
    new = selection - existing
    if not selection & existing:
        raise ValueError("The extension must intersect the existing tile map")
    if any(not within_dem(c) for c in new):
        raise ValueError("New cells need elevation data outside S08E110")
    return {"existing_tiles": len(existing), "new_cells": sorted(new),
            "total_tiles": len(existing | selection), "places": names}


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("route", type=Path)
    args = parser.parse_args()
    print(json.dumps(plan(json.loads(args.manifest.read_text()), json.loads(args.route.read_text())), indent=2))
