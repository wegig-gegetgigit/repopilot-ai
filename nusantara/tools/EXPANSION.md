# Perluasan peta: Secang–Temanggung (draft)

Data sumber yang **sudah ada** pada `public/data/local.osm.pbf` memuat node kota Temanggung (OSM node 10957525360, 110.1755869°, -7.3162826°) dan node Secang (10951571617). Pemilihan sel koridor adalah mask, bukan garis jalan rekaan. Jalan, bangunan dan air baru dibaca dari PBF yang sama.

## Rencana dan build terisolasi

```sh
python tools/expansion_plan.py public/map/index.json tools/temanggung-route.json
python -m unittest discover -s tools -p 'expansion_plan_test.py'
```

Rencana pada manifest 0.12.0: 375 sel dasar, 21 sel tambahan (84 km² area sel), total 396. Pertahankan origin, akses lokasi dan kredit peta. `Temanggung` adalah tujuan jelajah, bukan kecamatan Magelang. Jangan menambahkan ke daftar distrik Magelang.

Pasang requirements Python versi yang tercantum di folder ini dalam environment terpisah. Gunakan salinan lengkap direktori `public/map` sebagai staging, bukan sumber asli. Elevasi memakai tile S08E110 dari [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) ([HGT](https://s3.amazonaws.com/elevation-tiles-prod/skadi/S08/S08E110.hgt.gz)).

```sh
python tools/convert.py public/data/local.osm.pbf /path/S08E110.hgt.gz /path/staging/public/map --extend tools/temanggung-route.json
```

Converter hanya menghasilkan GLB baru, dan menyatukan manifest setelah semua selesai. Pengujian 2 Januari 2027: 21 GLB baru, 38.712 fitur bangunan, 25.542 segmen jalan, 1.544 fitur air; 375 GLB sebelumnya tetap sama secara SHA-256. Semua tile baru punya 6.561 titik elevasi finite. Node kota Temanggung dipertahankan sebagai bukti, akses permainan diproyeksikan 47 m ke OSM way 770740263 di jalan yang dapat dilalui dan tidak berada di dalam bangunan. Ini bukan validasi render atau FPS.

Pipeline staging selesai: 580.246 tapak bangunan, 481.158 segmen jalan, 12.675 POI (semua ID lama dipertahankan, 87 tambahan). 35.574 override lebar jalan diverifikasi; satu perubahan pada tile dasar di perbatasan adalah konsekuensi indeks bangunan lintas tile. Enam tes planner dan 44 tes Node gabungan visual/GPS/peta lulus, termasuk rute Magelang–Temanggung dua arah dengan akses jalan <12 m. Build Vite dan offline selesai. Sebelum rilis, verifikasi tampilan 3D dan gameplay perangkat PC/Android. Jangan satukan tile asli dengan graf lama. Pertahankan ODbL 1.0 dan atribusi © OpenStreetMap contributors serta SRTM via AWS Terrain Tiles; lihat `public/data/BACA.txt` asli.
