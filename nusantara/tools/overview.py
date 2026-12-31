"""Render a zoomed-out road and relief layer. Detailed zoom reads the street tiles."""

import gzip
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

root = Path("public")
manifest = json.loads((root / "map/index.json").read_text())
tiles = manifest["tiles"]
x0 = min(t["x"] for t in tiles) - 1000
z0 = min(t["z"] for t in tiles) - 1000
width = max(t["x"] for t in tiles) + 1000 - x0
height = max(t["z"] for t in tiles) + 1000 - z0
scale = 20
out = Image.new("RGB", (width // scale, height // scale), "#102128")
draw = ImageDraw.Draw(out)
layers = [[], [], [], [], []]
for t in tiles:
    data = json.loads(
        gzip.decompress((root / "streets" / (Path(t["file"]).stem + ".bin")).read_bytes())
    )
    elev = np.array(data["y"]).reshape(81, 81) / 100
    dy, dx = np.gradient(elev, 25)
    light = np.clip(1 + 0.95 * dx + 1.6 * dy, 0.48, 1.75)
    hill = np.clip((elev - 300) / 1800, 0, 1)
    pixels = np.stack([40 + hill * 38, 70 + hill * 23, 64 + hill * 12], axis=-1) * light[:, :, None]
    image = Image.fromarray(pixels.astype("uint8"))
    out.paste(
        image.resize((2000 // scale, 2000 // scale)),
        ((t["x"] - 1000 - x0) // scale, (t["z"] - 1000 - z0) // scale),
    )
    for a, b, u, v, kind, w, _, road, *_ in data["lines"]:
        if kind == "water" and w >= 2:
            n = 0
        elif kind == "road" and w >= 2.75:
            n = (
                4
                if road in {"trunk", "primary", "motorway"}
                else 3
                if road in {"secondary", "tertiary"}
                else 2
                if w >= 4.5
                else 1
            )
        else:
            continue
        layers[n].append(((a - x0) / scale, (b - z0) / scale, (u - x0) / scale, (v - z0) / scale))
for lines, c, w in zip(
    layers, ["#318eaa", "#47605d", "#597470", "#a5b4a0", "#e3af63"], [2, 1, 1, 2, 3], strict=True
):
    for line in lines:
        draw.line(line, fill=c, width=w)
(root / "art").mkdir(exist_ok=True)
out.save(root / "art/region.webp", quality=91)
print(out.size, x0, z0, width, height)
