# Lintas Jawa 0.12.0 · Magelang–Jogja

[Unduh dan mainkan](README.md) · [Aset, sumber dan foto acuan](REFERENSI.md) · [Paket](unduh/) · [SHA-256](unduh/SHA256SUMS.txt)

![Alun-Alun Barat dalam mode Seimbang](screens/alun-alun.jpg)

## Apa yang berubah sejak 0.11

**Jalan dan trotoar.** Ada perubahan pada 32.495 segmen di 282 dari 375 petak peta. Jalan Alun-Alun Barat yang sebelumnya 6,8 m menjadi 8,1–8,6 m di dalam game. Lebar baru ikut menentukan letak marka, tepi trotoar, jalur kendaraan dan posisi parkir. Perubahan menggunakan kelas jalan, jumlah lajur jika tersedia, arus satu arah dan jarak ke tapak bangunan dalam data permainan.

| Kelas OSM | Segmen yang diperlebar |
|---|---:|
| tertiary | 17.976 |
| primary | 4.751 |
| secondary | 3.974 |
| residential | 2.077 |
| trunk | 1.883 |
| unclassified | 1.834 |

Skrip [landscape.py](tools/landscape.py) memeriksa jarak ke tapak bangunan, termasuk di petak tetangga. Untuk pelebaran tambahan, jarak bebas minimum dari aspal ke tapak adalah 90 cm. Gang pejalan kaki, tangga, jalan servis, jembatan, terowongan dan ruas dengan tag lebar eksplisit tidak ikut dilebarkan. Data hasil konversi sebelumnya, termasuk batas lebar minimumnya, tetap tersedia. Ukuran ini perkiraan. Batas tapak tidak mencakup semua dekorasi, atap atau benda bergerak.

**Lingkungan.** Pegunungan di kejauhan memakai data SRTM. Profilnya berubah menurut lokasi dan arah pandang. Ada efek bekas ban dan cat marka aus, dahan dan akar tambahan, detail lis, ujung kayu atap, tirai, serta perubahan fasad dua gedung dekat Tugu. Penempatan kendaraan parkir dan tiang di dekat simpang Tugu dikurangi agar pandangan ke monumen lebih terbuka.

[Foto Tugu Jogja](screens/tugu-jogja.jpg) · [Malioboro](screens/malioboro.jpg) · [Sawah Sleman dalam mode Detail](screens/sawah-sleman.jpg) · [Kontrol sentuh](screens/sentuh.jpg)

**Karakter.** Sistem menggilir 12 profil warga menurut area dan siklus kemunculan. Pakaian, warna kulit, tinggi, rambut, aksesori serta dialog bervariasi. Coba sapa juru parkir, penjahit, fotografer atau petani dengan **E**, kemudian pilih **2**. Karakter dapat berhenti sebentar dan memberi isyarat. Pemain menggeser berat badan saat diam. Pada siang hari di luar area candi, bayangan tubuh pemain saat berjalan mengikuti gerak sendi kecuali dalam mode Hemat. Tampilan pilihan percakapan menyembunyikan tombol aksi sekitar agar jawaban mudah diketuk.

## Dua kegiatan baru

![Titipan di Pasar Alun-Alun](screens/titipan.jpg)

**J → Titipan Bu Ratih.** Ambil pesanan yang sudah dibayar di tiga lapak dengan **B** atau ketuk **Ambil**. Pemain bebas memilih urutan. Kembali ke Bu Ratih di pintu pasar lalu tekan **E**. Upah Rp38.000 dan bonus Rp7.000 bila ketiga barang terkumpul sebelum 55 detik simulasi. Setelah sukses, daftar berikutnya berganti. Ada enam kombinasi.

![Liputan malam di Liong Hok Bio](screens/liputan.jpg)

**J → Fotografer keliling.** Potret Menara Air saat siang, lalu Liong Hok Bio dan Tugu Jogja saat malam. Gunakan **M → Ikon kota → Kunjungi lokasi** untuk berpindah. Sesuaikan waktu dan arah kamera lalu tekan **P**. Upah Rp65.000 per rangkaian tiga foto. Tiga rute bergiliran mencakup sembilan lokasi. Paspor Foto tetap mencatat kunjungan terpisah dari kriteria liputan.

## Pengujian

- **Otomatis.** 36 tes game lulus. Pengujian baru mencocokkan setiap perubahan lebar jalan dengan petak dan ID way, memeriksa elevasi di sekitar Merapi dan Merbabu, variasi penduduk, aturan bonus dan tiga rute foto. Pemeriksaan repo meliputi Ruff, mypy, pytest, tes frontend, pemeriksaan tipe dan build.
- **Simulasi terkendali di Chromium.** [Uji misi](tools/check_commissions.py) mengatur waktu animasi, menggunakan masukan keyboard dan tombol layar. Pesanan pasar terkirim dengan bonus. Liputan menerima foto di tiga tujuan dan menolak waktu yang salah. Saldo naik dari Rp20.000 menjadi Rp130.000 setelah dua kegiatan. Angka ini tidak mengukur FPS.
- **Uji browser dengan animasi berjalan.** [Uji Paspor Foto](tools/check_passport.py) mengambil JPG dari Tugu Jogja dan memeriksa cap setelah muat ulang. Uji paket memakai aset WebView dan peluncur Linux yang dibuat dari sumber peluncur Windows. Tanda tangan APK diuji dengan apksigner v2 dan v3.
- **Batas pengujian.** Belum ada pengukuran di Windows 11 RAM 8 GB atau Android fisik. Peluncur Windows belum ditandatangani. APK menggunakan kunci pengembangan. Uji PostgreSQL di repo induk dilewati karena basis data pengujian belum dikonfigurasi.

## Pilihan grafis dan reproduksi

Mulai dengan **Otomatis**. Lihat resolusi tekstur aktif di menu ☰. Profil **Detail** memakai empat tekstur 2K, **Hemat** dan **Ringan** memakai 1K. Muat ulang setelah mengubah profil untuk mengganti tekstur dan perataan tepi. Simpan foto yang diinginkan sebelum menutup pratinjau.

Dari direktori `nusantara`, ikuti prasyarat [pengembangan](README.md#pengembangan). Jalankan `npm ci`, `npm test`, `npm run build` dan `npm run ports`. Perintah `python3 tools/package_game.py --source` memeriksa data, menguji arsip dan membuat paket di `dist/packages`. Kunci penandatanganan lokal tidak masuk ke Git. Untuk mengulang uji browser, jalankan `npm run preview`, kemudian jalankan dua skrip pengujian Chromium dari terminal lain dengan Playwright Python terpasang. Variabel `CHROMIUM` dapat menunjuk ke lokasi browser selain `/usr/bin/chromium`.

Data dasar mencakup 540.769 tapak bangunan, 455.618 segmen jalan dan 12.588 titik tempat. Detail khusus hanya tersedia di lokasi terpilih. Peta © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), elevasi SRTM dan tekstur Poly Haven CC0.
