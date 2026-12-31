"""Check exported mesh integrity, terrain seams and location coverage."""

import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np
import trimesh

root = Path(sys.argv[1])
manifest = json.loads((root / "index.json").read_text())
size = manifest["size"]
terrain = {}
counts = Counter()
for tile in manifest["tiles"]:
    path = root / tile["file"]
    assert tile["bytes"] == path.stat().st_size
    scene = trimesh.load_scene(path, process=False)
    counts.update(tile["counts"])
    assert set(scene.geometry) == {"terrain", *tile["counts"]}
    for mesh in scene.geometry.values():
        assert len(mesh.faces) and np.isfinite(mesh.vertices).all()
        assert 0 <= mesh.faces.min() <= mesh.faces.max() < len(mesh.vertices)
    grid = scene.geometry["terrain"].vertices.reshape(81, 81, 3)
    x, z = tile["x"], tile["z"]
    assert (x, z) not in terrain
    terrain[x, z] = grid + [x, 0, z]
for (x, z), grid in terrain.items():
    if (x + size, z) in terrain:
        np.testing.assert_allclose(grid[:, -1], terrain[x + size, z][:, 0], atol=0.001)
    if (x, z + size) in terrain:
        np.testing.assert_allclose(grid[-1], terrain[x, z + size][0], atol=0.001)
for x, z in manifest["places"].values():
    assert (round(x / size) * size, round(z / size) * size) in terrain
print(len(terrain), "tiles", counts)
