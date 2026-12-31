"""Named OSM localities and landmarks for the enlarged Magelang extract."""

import json
from pathlib import Path

import trimesh

# Town nodes, or public landmarks near the district centre. Dukun uses the
# vicinity of way/node 9801179304. These are access points, not district polygons.
districts = {
    "Bandongan": [-3148, -1458],
    "Borobudur": [-1534, 14474],
    "Candimulyo": [6135, 1778],
    "Dukun": [12438, 7462],
    "Grabag": [11919, -11682],
    "Kajoran": [-13273, 2845],
    "Kaliangkrik": [-11718, -1366],
    "Mertoyudan": [1095, 5093],
    "Mungkid": [3832, 8548],
    "Muntilan": [7165, 11295],
    "Ngablak": [20251, -8098],
    "Ngluwar": [7470, 19365],
    "Pakis": [12652, -2744],
    "Salam": [10651, 16391],
    "Salaman": [-9574, 11433],
    "Sawangan": [11920, 6503],
    "Secang": [3195, -9411],
    "Srumbung": [12512, 13309],
    "Tegalrejo": [5912, -1764],
    "Tempuran": [-6225, 7970],
    "Windusari": [-3986, -8321],
}
root = Path("public/map")
path = root / "index.json"
m = json.loads(path.read_text())
m["districts"] = list(districts)
m["places"] = {
    "Magelang": [0, 0],
    "Pasar Alun-Alun": [-19, 34],
    "Artos Mall": [791, 2973],
    "Plaza Muntilan": [7180, 11400],
    "Pasar Kebonpolo": [676, -1480],
    "Kota Mungkid": [241, 12695],
    **m["places"],
    **districts,
}
for name, (x, z) in m["places"].items():
    i, j = round(x / 2000), round(z / 2000)
    mesh = trimesh.load_scene(root / f"{i}_{j}.glb", process=False).geometry["terrain"]
    h = mesh.vertices[:, 1].reshape(81, 81)
    m["heights"][name] = round(
        float(h[40 + round((z - j * 2000) / 25), 40 + round((x - i * 2000) / 25)]), 1
    )
path.write_text(json.dumps(m, indent=1))
