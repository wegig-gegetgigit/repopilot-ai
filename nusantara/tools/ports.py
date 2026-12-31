"""Prepare equal read-only web payloads for Windows and the Android WebView."""

import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

dist = Path("dist")
stage = Path(sys.argv[1])
files = [dist / "map/index.json"]
for group in (
    "art/*.webp",
    "assets/*.js",
    "assets/*.css",
    "streets/*.bin",
    "data/contoh-svg/*.svg",
):
    files.extend(sorted(dist.glob(group)))
index = (dist / "index.html").read_text()
start = index.index('<a href="./atlas.html"')
index = index[:start] + index[index.index("</a>", start) + 4 :]
# Stay offline. The Android client cannot open external links, including OSM.
attribution = (
    Path("public/data/BACA.txt").read_text() + "\n" + Path("node_modules/three/LICENSE").read_text()
)
with (
    ZipFile(stage / "web.zip", "w", ZIP_DEFLATED, compresslevel=2) as pc,
    ZipFile(stage / "raw.apk", "a", ZIP_DEFLATED, compresslevel=2) as apk,
):

    def write(name, data):
        pc.writestr(name, data)
        apk.writestr("assets/web/" + name, data)

    write("index.html", index)
    write("credits.txt", attribution)
    for path in files:
        write(path.relative_to(dist).as_posix(), path.read_bytes())
    apk.write(stage / "dex/classes.dex", "classes.dex")
