# Pratinjau procedural geometry — Lintas Jawa 0.14
Aktif otomatis dalam Jelajah: bentuk bangunan sebelumnya tetap dibuat dari tapak peta. Tambahan ini mengganti billboard vegetasi dekat area aktif dengan mesh 3D di runtime:
- Pohon jalan, hutan, kebun dan semak: batang/tangkai bertaper, cabang, beberapa kanopi tidak rata, warna per instance, bentuk ditentukan seed koordinat.
- Padi: 13 helai geometrik berlekuk per rumpun, bergerak lewat uniform angin yang sudah dipakai padi. Lokasi hanya dari mask sawah yang semula digunakan.
- LOD: Hemat hingga 22 pohon 3D dan 160 rumpun; Ringan/Seimbang hingga 60 pohon dan 320 rumpun; Detail hingga 132 pohon dan 640 rumpun per rebuild area. Billboard asli tetap untuk sisanya; maksimum lima draw call tambahan (dua per kelompok pohon, satu padi). Batas bukan jaminan FPS.
- Batang, posisi pohon, collision grid, jalan, elevasi, tapak, navigasi, misi dan save tidak ditambah/diubah oleh geometri visual. Spatial mask dan OSM asli tetap digunakan; bentuk tanaman adalah interpretasi, bukan rekaman spesies/ukuran nyata.
- Mesh/material lokal dibuang saat area lama dilepas; geometri dibangun kembali saat area berpindah.

Uji: `npm test`, `npm run build`. Untuk preview gabungan peta, masukkan GPS fix PR #1 dan data delta PR #3 serta cargo PR #4; patch source ini tidak mengandung binary peta. Uji geometry mencakup seed, LOD, tipe mesh, per-instance bounds, scrub, jumlah blade dan posisi. Distribusi browser offline tidak membutuhkan server. Jangan menjanjikan performa Android/PC dari software renderer.
