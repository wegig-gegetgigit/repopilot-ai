"""Build a searchable OSM street index with a representative segment per name per tile."""

import csv
import gzip
import json
import math
from pathlib import Path

root = Path("public")
index = json.loads((root / "map/index.json").read_text())
rows = []
for tile in index["tiles"]:
    name = Path(tile["file"]).stem
    lines = json.loads(gzip.decompress((root / "streets" / (name + ".bin")).read_bytes()))["lines"]
    longest = {}
    for x, z, u, v, kind, _w, label, road, surface, tags, osm in lines:
        if kind != "road" or not label:
            continue
        length = math.hypot(u - x, v - z)
        if label not in longest or longest[label][0] < length:
            longest[label] = (
                length,
                dict(
                    name=label,
                    x=round((x + u) / 2, 2),
                    z=round((z + v) / 2, 2),
                    osm=osm,
                    road=road,
                    surface=surface,
                    lanes=tags.get("lanes", ""),
                    width=tags.get("width", ""),
                    oneway=tags.get("oneway", ""),
                    maxspeed=tags.get("maxspeed", ""),
                    tile=name,
                ),
            )
    rows.extend(v for _, v in longest.values())
rows.sort(key=lambda p: p["name"])
print(len(rows), len({p["name"] for p in rows}))
(root / "streets/roads.bin").write_bytes(
    gzip.compress(json.dumps(rows, separators=(",", ":"), ensure_ascii=False).encode(), mtime=0)
)
with (root / "data/jalan.csv").open("w", encoding="utf-8-sig") as out:
    writer = csv.DictWriter(out, fieldnames=rows[0])
    writer.writeheader()
    for p in rows:
        writer.writerow(
            {
                k: "'" + v if isinstance(v, str) and v.startswith(("=", "+", "-", "@")) else v
                for k, v in p.items()
            }
        )
