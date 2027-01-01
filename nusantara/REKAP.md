# Lintas Jawa 0.11.0 · Catatan versi uji

[Unduhan dan panduan](README.md) · [Acuan visual](REFERENSI.md) · [Paket game](unduh/) · [Checksum SHA-256](unduh/SHA256SUMS.txt)

![Alun-Alun Magelang di game](screens/alun-alun.jpg)

## Coba perjalanan pertama

1. Ekstrak ZIP Windows x64 dan jalankan `Lintas-Jawa.exe`. Biarkan konsol terbuka selama bermain. Untuk main tanpa peluncur, ekstrak ZIP browser dan buka `Jelajah-Jawa.html` di Chrome atau Edge terbaru.
2. Tekan **M** atau ketuk radar, buka **Ikon kota**, lalu pilih **Tugu Jogja**. Pilih **Kunjungi lokasi** untuk langsung ke sana. **Tandai tujuan** memasang rute dari posisi sekarang.
3. Tekan **P** atau ketuk kamera. Foto dalam radius 12 m dari titik pandang memberi satu cap dan 1 XP saat pertama kali diambil. **Lihat lokasi** membuka daftar untuk mencari cap berikutnya. Foto di luar titik pandang juga bisa diambil.
4. Pilih **Unduh JPG** di browser atau PC. Di aplikasi Android, gunakan tangkapan layar perangkat. Game menyimpan progres di penyimpanan lokal. Simpan sendiri foto yang ingin disimpan sebelum menutup pratinjau.
5. Tekan **J** untuk memilih aktivitas seperti ojek. Coba ubah waktu lewat ikon matahari untuk melihat lokasi yang sama pada malam hari.

![Paspor Foto di Tugu Jogja](screens/paspor.jpg)

[Lihat JPG hasil kamera dalam game](screens/hasil-foto.jpg) · [Tampilan sentuh](screens/sentuh.jpg) · [Misi ojek](screens/ojek.jpg)

## Perubahan dari 0.10

- **Antarmuka**. Level, stamina, XP, saldo dan tujuan berada di kiri atas. Kompas, radar dan pintasan ada di kanan atas. Di layar sentuh, stik gerak ada di kiri dan tombol aksi di kanan menyesuaikan keadaan pemain.
- **Perjalanan**. Lima sudut pandang di pusat Magelang dilengkapi delapan titik baru atau yang ditata ulang di Terminal Muntilan, Pasar Tempel, Sleman City Hall, Jombor, [Jogja City Mall](screens/jogja-city-mall.jpg), [Tugu Jogja](screens/tugu-jogja.jpg), [Malioboro](screens/malioboro.jpg) dan [Benteng Vredeburg](screens/vredeburg.jpg). Tiga titik menggantikan posisi pintasan lama.
- **Lingkungan**. Detail baru mencakup gerbang benteng dan jembatan, peron, kaca dan pilar mal, kios, kerai bambu, kanopi serta papan nama jalan. Model dibuat dengan kode berdasarkan data peta dan pengamatan terhadap [35 foto](REFERENSI.md). Sebagian foto berasal dari tahun yang berbeda.
- **Grafis**. Aspal, genteng, paving, rumput dan plester memakai tekstur 1024 × 1024. Langit memakai 3072 × 1536. Profil Seimbang dan Detail mengaktifkan perataan tepi saat dimuat. Di Windows 11 dengan RAM 8 GB, coba Otomatis dulu. Jika tersendat, pilih Ringan atau Hemat dan muat ulang.
- **Progres**. Stamina pulih saat tidak berlari. XP bertambah lewat misi, kunjungan kecamatan baru dan cap foto. Setiap 5 XP menaikkan level. Cap disimpan bersama progres lama. Mengambil foto berulang di tempat yang sama tidak memberi XP tambahan.

## Cakupan dan batas

Data dasar versi ini tetap mencakup 375 petak, 540.769 tapak bangunan, 455.618 segmen jalan dan 12.588 titik tempat. Angka tapak bangunan menghitung bentuk dasar di peta. Hanya lokasi terpilih yang mendapat pemodelan khusus. Nama jalan mengikuti data yang tersedia. Beberapa nama usaha, bentuk fasad, posisi ornamen dan ukuran bangunan merupakan perkiraan. Sebagian rumah bisa dimasuki. Beberapa dekorasi masih bisa ditembus. Peta ini untuk permainan.

Tangkapan layar berasal dari game selama pengembangan 0.11. Sebagian diambil dengan waktu simulasi dikendalikan agar sudutnya konsisten. Pada beberapa gambar awal, tombol kamera belum ada.

## Pengujian

**Tes otomatis dan integritas data**

- 31 tes game lulus, termasuk pemeriksaan titik pandang, progres lama dan cap foto.
- Pemeriksaan tata letak mencakup kondisi berjalan, berkendara dan dua tahap dialog pada tujuh ukuran layar, dari 568 × 320 hingga 1366 × 768 termasuk 393 × 810.
- Skrip pengemasan membaca petak jalan, memeriksa ketersediaan berkas peta dan spanduk, mencocokkan jumlah objek dengan statistik, menguji arsip dan menghitung SHA-256. Tanda tangan uji APK lolos pemeriksaan v2 dan v3.

**Uji interaksi di Chromium**

- Peta menampilkan 13 ikon kota dan 21 kecamatan. Perpindahan ke Tugu Jogja, pengambilan JPG, cap pertama, penyimpanan setelah muat ulang dan pencegahan cap ganda berhasil.
- Dalam simulasi kontrol sentuh, misi ojek selesai dan saldo Rp52.000 tetap tersimpan setelah muat ulang.
- Lingkungan pengujian memakai Linux dan WebGL perangkat lunak. Simulasi layar sentuh dan pengujian aset di Chromium tidak mengukur FPS atau kompatibilitas pada PC Windows 11 RAM 8 GB maupun ponsel Android fisik. Peluncur Windows versi uji belum ditandatangani.

## Membangun ulang

Dari direktori `nusantara`, ikuti prasyarat Node, Go, JDK dan Android SDK di [README](README.md). Gunakan Python 3.12 untuk pengemasan.

```sh
npm ci
npm test
npm run build
npm run ports
python3 tools/package_game.py --source
```

Paket ada di `dist/packages`. Opsi `--source` juga menyusun arsip dari berkas game yang dilacak Git, tanpa menduplikasi folder unduhan. Kunci penandatanganan lokal tidak disertakan. Uji Paspor Foto dengan `npm run preview` lalu jalankan `python3 tools/check_passport.py` dari terminal lain dengan Playwright Python dan Chromium terpasang. Atur variabel `CHROMIUM` jika lokasi program berbeda dari `/usr/bin/chromium`.

Data peta © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), elevasi SRTM. Sumber dan lisensi aset lainnya ada di [README](README.md).
