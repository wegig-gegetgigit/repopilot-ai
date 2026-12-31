"""Link mapped rice fields in the playable tiles to crop and name evidence."""

import gzip
import json
from pathlib import Path

import osmium

root = Path("public/streets")
eligible = {}
for way in osmium.FileProcessor("public/data/local.osm.pbf").with_filter(
    osmium.filter.KeyFilter("landuse", "crop")
):
    if not way.is_way() or not way.is_closed():
        continue
    tags = way.tags
    crop = tags.get("crop", "").lower()
    name = tags.get("name", "")
    if crop in ("rice", "padi", "paddy", "paddy_rice"):
        eligible[way.id] = ["crop", name]
    elif not crop and tags.get("landuse") == "farmland" and "sawah" in name.lower():
        eligible[way.id] = ["name", name]
found = {}
for f in root.glob("*_*.bin"):
    for i, kind, _ring in json.loads(gzip.decompress(f.read_bytes()))["areas"]:
        if i in eligible and kind in ("farmyard", "farmland"):
            found[i] = eligible[i]
Path("rice.json").write_text(json.dumps(found, sort_keys=True, ensure_ascii=False, indent=1) + "\n")
print(len(found), sum(v[0] == "crop" for v in found.values()))
