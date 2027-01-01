"""Verify map exports and package offline builds. Run in nusantara after npm run ports."""

import argparse
import gzip
import hashlib
import json
import shutil
import subprocess
from collections import Counter
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

packages = ["Lintas-Jawa-Android.apk", "Lintas-Jawa-PC.zip", "Jelajah-Jawa.zip"]


def verify_map():
    stats = Counter()
    areas = set()
    streets = Path("public/streets")
    tiles = json.loads(Path("public/map/index.json").read_text())["tiles"]
    for tile in tiles:
        file = Path("public/map") / tile["file"]
        if not file.is_file():
            raise FileNotFoundError(file)
        with gzip.open(streets / (file.stem + ".bin")) as stream:
            data = json.load(stream)
        if len(data["y"]) != 81**2:
            raise ValueError(f"Missing heights in {file}")
        stats.update(line[4] for line in data["lines"])
        stats.update(obj[2] for obj in data["objects"])
        stats["buildings"] += len(data["buildings"])
        areas.update(area[0] for area in data["areas"])
    stats["areas"] = len(areas)
    with gzip.open(streets / "places.bin") as stream:
        places = json.load(stream)
    stats["places"] = len(places)
    if stats != json.loads((streets / "stats.json").read_text()):
        raise ValueError(f"Map counts differ from stats.json: {stats}")
    signs = [place["contoh"] for place in places if place.get("contoh")]
    for sign in signs:
        if not (Path("public/data") / sign).is_file():
            raise FileNotFoundError(sign)
    print(f"{len(tiles)} tiles, {len(places)} places, {len(signs)} sign references OK", flush=True)


def verify_archive(file):
    with ZipFile(file) as zip_file:
        bad = zip_file.testzip()
        if bad:
            raise ValueError(f"Bad archive entry in {file}: {bad}")


def build_browser(target, source=False):
    temp = target.with_suffix(".tmp")
    with ZipFile(temp, "w", ZIP_DEFLATED, compresslevel=4) as archive:
        for path in (
            "dist/Jelajah-Jawa.html",
            "dist/Lintas-Jawa.html",
            "public/data/BACA.txt",
            "README.md",
            "REFERENSI.md",
            "REKAP.md",
        ):
            archive.write(path, Path(path).name)
        archive.write("node_modules/three/LICENSE", "Three-LICENSE.txt")
        archive.writestr(
            "MULAI.txt",
            (
                "Ekstrak ZIP, buka Jelajah-Jawa.html di Chrome atau Edge terbaru. "
                "Tekan M atau ketuk radar, pilih Ikon kota lalu Kunjungi lokasi. "
                "Tekan P atau ketuk kamera untuk memotret. J membuka aktivitas. "
                "Buka Lintas-Jawa.html untuk misi kurir. Lihat README.md untuk kontrol lengkap.\n"
            ),
        )
        for photo in sorted(Path("screens").glob("*.jpg")):
            archive.write(photo)
        if source:
            # Exclude untracked files such as local signing keys and dependency caches.
            paths = subprocess.check_output(["git", "ls-files", "-z", "--", "."])
            for raw in paths.split(b"\0"):
                if raw and not raw.startswith(b"unduh/"):
                    path = Path(raw.decode())
                    archive.write(path, Path("nusantara") / path)
    verify_archive(temp)
    temp.replace(target)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", action="store_true", help="also bundle tracked game sources")
    args = parser.parse_args()
    verify_map()
    out = Path("dist/packages")
    out.mkdir(exist_ok=True)
    for name in packages[:2]:
        file = Path("dist/ports") / name
        verify_archive(file)
        shutil.copyfile(file, out / name)
    build_browser(out / packages[-1])
    with (out / "SHA256SUMS.txt").open("w") as checksums:
        for name in packages:
            with (out / name).open("rb") as stream:
                digest = hashlib.file_digest(stream, "sha256").hexdigest()
            checksums.write(f"{digest}  {name}\n")
            print(name, digest, flush=True)
    if args.source:
        build_browser(out / "Lintas-Lengkap.zip", source=True)


if __name__ == "__main__":
    main()
