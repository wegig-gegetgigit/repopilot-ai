# Lintas Jawa 0.12 · Magelang–Jogja

**Unduh versi uji 0.12.0** · [Android](https://github.com/wegig-gegetgigit/repopilot-ai/raw/refs/heads/main/nusantara/unduh/Lintas-Jawa-Android.apk) · [Windows x64](https://github.com/wegig-gegetgigit/repopilot-ai/raw/refs/heads/main/nusantara/unduh/Lintas-Jawa-PC.zip) · [Browser offline](https://github.com/wegig-gegetgigit/repopilot-ai/raw/refs/heads/main/nusantara/unduh/Jelajah-Jawa.zip) · [SHA-256](unduh/SHA256SUMS.txt)

Pilih satu paket. Untuk langsung main tanpa instalasi, ekstrak ZIP browser dan buka `Jelajah-Jawa.html`. Tekan **J** untuk memilih satu dari delapan kegiatan atau **M** untuk membuka peta.

Game WebGL 2 satu pemain. **Jelajah** menggunakan jaringan jalan, elevasi dan tapak bangunan dari Kabupaten Magelang, Kota Magelang, dan koridor ke Jogja. **Misi Jalan Pulang** memakai jalur rekaan pendek dengan tujuan pengantaran. Keduanya berjalan di browser modern yang mendukung WebGL 2. Jelajah juga memerlukan DecompressionStream (gzip).

[Rekap perubahan dan pengujian](REKAP.md) · [Acuan visual](REFERENSI.md)

**Paspor Foto** · Tekan **P** atau ketuk kamera di titik Ikon kota untuk mendapat cap. Setiap tempat memberi 1 XP sekali. Pilih **Lihat lokasi** untuk mencari cap yang belum terkumpul. Di browser dan PC, pilih **Unduh JPG**. Di APK Android, gunakan tangkapan layar perangkat.

## Baru di 0.12

- Lebar aspal disesuaikan pada 32.495 segmen. Sebagai contoh, di Jalan Alun-Alun Barat lebar dalam game berubah dari 6,8 m menjadi 8,1–8,6 m. Perubahan ini merupakan estimasi dari kelas jalan, arah, lajur dan jarak ke bangunan.
- Profil pegunungan mengikuti elevasi SRTM dari posisi pemain di peta. Lihat [Sawah Sleman](screens/sawah-sleman.jpg) untuk mencoba.
- Pejalan kaki berganti antara 12 profil dengan pakaian, alat kerja, sapaan dan petunjuk berbeda. Tekan **E** saat dekat lalu pilih **2** untuk mendengar kabar.
- Tekan **J** untuk mencoba [Titipan Bu Ratih](screens/titipan.jpg) dan [Fotografer keliling](screens/liputan.jpg).

## HUD dan perjalanan ke Jogja

**Pratinjau pencahayaan sore (cabang pengembangan)** · Buka menu ☰ dan aktifkan **Cahaya sore** untuk warna matahari hangat, kabut keemasan dan bayangan yang lebih panjang. Tekan sekali lagi untuk kembali ke siang. Tombol matahari masih berganti siang/malam seperti sebelumnya; sore dihitung sebagai siang untuk aktivitas fotografi dan tidak menambah tekstur atau lampu baru. Periksa performa dan tampilan pada perangkat sebelum rilis.

![Tugu Jogja di dalam game](screens/tugu-jogja.jpg)

Tekan **M** atau ketuk radar di kanan atas. Pilih **Ikon kota**, pilih nama dari daftar, lalu tekan **Kunjungi lokasi** untuk langsung pindah atau **Tandai tujuan** untuk mengikuti rute. Ikon bendera membuka misi, matahari mengganti waktu, dan ☰ membuka pengaturan.

- Ada 13 sudut pandang, termasuk **Terminal Muntilan**, **Pasar Tempel**, **Sleman City Hall**, **Jombor**, [**Jogja City Mall**](screens/jogja-city-mall.jpg), **Tugu Jogja**, [**Malioboro**](screens/malioboro.jpg) dan [**Benteng Vredeburg**](screens/vredeburg.jpg). Tiga pintasan lama memakai posisi baru. Peta dasar tetap sama.
- Di [layar sentuh](screens/sentuh.jpg), tahan stik kiri untuk berjalan. Tahan tombol lari sambil bergerak untuk berlari. Saat [berkendara](screens/ojek.jpg), gunakan tombol gas dan rem. Tombol aksi lain muncul di dekat orang, kendaraan, rumah dan lapak.
- Bar hijau menunjukkan stamina. Berlari terus menghabiskannya dalam 32 detik. Pemain akan berjalan hingga stamina pulih sekitar sepertiga. Balapan sprint bebas biaya stamina. Bar biru menunjukkan XP. Mulai dengan 1 XP, dapatkan 1 XP tiap menyelesaikan misi, mengunjungi kecamatan baru lewat peta, atau mendapat cap foto baru. Tiap 5 XP menaikkan level. Lihat rincian di Aktivitas.
- Papan nama jalan mengambil nama ruas yang tersedia. Bentuk kanopi, kerai bambu, tenda, pilar dan dagangan merupakan interpretasi. [35 foto dan dasar penempatan bangunan](REFERENSI.md) menjelaskan rinciannya. Cakupan foto tidak merata, terutama di antara pusat kota.
- Langit memakai tekstur 3072 × 1536. Profil Detail memakai aspal, genteng, dinding plester dan paving 2048 × 2048. Otomatis dan Seimbang juga memilih 2K di desktop dengan lebih dari empat inti logis dan memori yang dilaporkan minimal 8 GB atau tidak diketahui. Hemat dan Ringan memakai 1K. Menu grafis menampilkan resolusi tekstur aktif. Muat ulang untuk mengganti set tekstur. Perataan tepi aktif saat game dimuat dalam profil Seimbang atau Detail. Muat ulang sesudah mengganti profil untuk menerapkan pilihan ini.

## Pusat Kota Magelang

![Jalan Alun-Alun Barat di mode Seimbang](screens/alun-alun.jpg)

Buka **M → Ikon kota**, pilih lokasi, lalu **Kunjungi lokasi**. Tombol nama tempat di daftar pintasan juga langsung memindahkan pemain. Coba **Menara Air**, **Gerbang Alun-Alun**, **Kauman**, [**Pecinan**](screens/pecinan.jpg) dan [**Liong Hok Bio**](screens/liong-hok-bio.jpg). Di kelenteng, tekan ikon matahari untuk melihat pencahayaan malam.

**Windows 11, RAM 8 GB** · Coba **Otomatis** dahulu. Pada desktop dengan lebih dari empat inti logis, perkiraan memori 8 GB atau memori yang tidak dilaporkan memulai permainan di **Seimbang**. Batasnya 1,44 juta piksel dengan skala adaptif 80–100%. Browser dapat membatasi pelaporan memori. Jika perlu, pilih **Ringan** atau **Hemat** lewat menu ☰. Kinerja juga bergantung pada GPU dan dukungan WebGL 2.

### Acuan visual dan batas akurasi

- [Menara air](https://commons.wikimedia.org/wiki/File:Kompor_raksasa_magelang.jpg), [jalan Alun-Alun](https://commons.wikimedia.org/wiki/File:Jalan_alun_alun_magelang.jpg) dan [pertokoan](https://commons.wikimedia.org/wiki/File:Magelang_shopping_center.jpg) oleh Handy.darklord12 (2011) menjadi acuan untuk panel menara, lampu kembar, palem, gerbang air mancur, jendela lantai atas dan tepi jalan.
- [Kabut di Kota Magelang](https://commons.wikimedia.org/wiki/File:Kabut_Di_Kota_Magelang.jpg) oleh SATELITBM (2022) memberi contoh kanopi dan suasana jalan. [Kelenteng Liong Hok Bio](https://commons.wikimedia.org/wiki/File:Klenteng-liong_hok_bio_magelang(1).jpg) oleh Pieselection77 (2023) menjadi acuan untuk lapisan atap, lampion dan pelataran.
- Model dibuat lewat kode. Foto hanya dipakai untuk pengamatan. Tapak [kelenteng](https://www.openstreetmap.org/way/704560221) dan 13 muka bangunan di Kauman dan Jalan Pemuda mengacu pada data © OpenStreetMap contributors. ID bangunan dan sisi fasad ada di `downtown.js`.
- Bentuk dan ukuran detail, letak beberapa ornamen, menara dan gerbang adalah perkiraan. Papan nama di 13 ruko itu rekaan. Lokasi baru menampilkan eksterior. Kondisi saat ini bisa berbeda dari foto. Tangkapan layar di atas diambil dari game dalam mode Seimbang pada 1366 × 768.

## Pilihan perangkat

- **Android** · APK uji untuk Android 8 ke atas, OpenGL ES 3, dan Android System WebView yang mendukung WebGL 2 serta DecompressionStream. Berkas peta ada di APK. Aplikasi tidak meminta izin internet. Tampilan lanskap.
- **Windows 10/11 x64** · Ekstrak ZIP dan jalankan Lintas-Jawa.exe. Browser bawaan membuka alamat lokal di PC. Biarkan jendela konsol terbuka sampai selesai bermain. Versi uji ini belum ditandatangani untuk Windows.
- **Browser** · Buka halaman game atau ekstrak Jelajah-Jawa.zip dan buka Jelajah-Jawa.html di Chrome atau Edge terbaru. Atlas GLB terpisah hanya disediakan di versi web dengan server dan paket sumber.
- **Progres Jelajah** · Menu Aktivitas menampilkan saldo, rekor sprint, kegiatan selesai dan jumlah tujuan kecamatan yang dikunjungi lewat peta. Progres tersimpan untuk profil dan alamat browser atau aplikasi yang sama. Menghapus data aplikasi, mengganti port lokal atau pindah perangkat bisa membuat progres tidak tersedia. Posisi dan misi yang sedang berjalan tidak disimpan. Untuk memulai dari nol pilih Hapus progres di menu pengaturan.

## Aktivitas baru

Tekan **J** atau tombol bendera. Memilih kegiatan memindahkan pemain ke lokasi awal dan mengganti kegiatan yang sedang berjalan. Buka kembali menu itu untuk membatalkan. Pindah lewat peta membatalkan kegiatan kecuali saat menjalankan Fotografer keliling.

- **Titipan Bu Ratih** memberi Rp38.000. Berjalanlah di tengah lorong pasar. Ambil tiga makanan yang sudah dibayar dengan **B** atau tombol **Ambil** di depan lapak. Urutannya bebas. Bila semua sudah terkumpul sebelum 55 detik waktu simulasi habis, bonusnya Rp7.000. Kembali ke Bu Ratih di gerbang dan tekan **E**. Ada enam daftar belanja bergiliran.
- **Fotografer keliling** memberi Rp65.000. Ambil tiga foto berurutan dengan **P** atau ikon kamera. Perhatikan waktu yang diminta dan arahkan kamera ke objek dari titik pandang. Gunakan tombol matahari untuk mengganti waktu. Pilih **M → Ikon kota → Kunjungi lokasi** untuk berpindah. Ada tiga rute bergiliran. Foto yang tidak memenuhi tugas tetap dapat menghasilkan cap paspor biasa.

- **Ojek Sleman** memberi Rp32.000. Ikuti garis biru, berhenti dalam 6 m dari titik jemput dan tunggu sampai penumpang naik. Berhenti lagi dalam 10 m dari titik turun dan tunggu sampai penumpang turun.
- **Sprint Alun-Alun** membawa pemain melalui enam titik dalam 22 detik. Gunakan Shift atau tombol Lari.
- **Jajanan pasar** mengharuskan pemain melewati gerbang pasar, mengambil pesanan di lingkaran dan kembali ke pemesan.
- **Titipan tetangga** mengantar pemain ke pintu rumah. Tekan **H** untuk masuk atau keluar dan **E** untuk menyapa penghuni. Di luar misi, dekati pintu rumah sampai tombol muncul. Dapur, ruang tamu, rutinitas dan penghuni merupakan rekaan dan menggunakan tata ruang bersama.
- **Panen padi** dimulai di Sawah Magelang. Dekati Pak Darto dan tekan **E**. Ambil tiap ikat dengan **E**, tunggu gerakan selesai dan kembalikan ke Pak Darto.
- **Ekspedisi Artos** menggunakan MPV. Ikuti garis biru dan panah jalan. Berhenti dalam jarak 20 m dari titik antar. Pilihan garasi juga menyediakan uji jalan gratis untuk Aruna MPV, Lintang Cross dan Merapi SUV. Ketiganya model fiktif.
- **Q** atau ikon kepalan tangan melayangkan pukulan sambil berjalan kaki. Hadap ke pejalan kaki dalam jarak sekitar 1,6 m. Warga yang terkena akan bereaksi, melindungi diri dan lari. Warga lain bisa melihat kejadian. **E** membuka percakapan. Gunakan **1/2** untuk tanya arah, dengar kabar atau meminta maaf. Memori bersifat lokal per warga simulasi di kawasan itu.
- Pukulan yang mengenai warga, pencurian kendaraan, merampok, atau menabrak pejalan kaki saat melaju kencang bisa menaikkan status dicari hingga lima bintang. Kecepatan petugas dan lama pengejaran meningkat. Titik merah di radar menunjukkan petugas di sekitar. Saat dikejar, selesaikan pengejaran sebelum memilih lokasi, kegiatan atau rumah.

## Data permainan dan navigasi

- **M → Sawah Magelang** dan **M → Sawah Sleman** memberi akses ke ladang yang tercatat. Lihat `rice.json` untuk ID way dan dasar kategorisasi. Dari 131 bidang padi, 103 memakai tag tanaman dan 28 memakai petunjuk nama sawah. Baris tanam, pematang, musim, petani dan arah pegunungan bersifat ilustratif. Peta detail memberi warna hijau muda untuk sawah. Tanah pertanian lain tetap menggunakan tekstur lahan umum.
- Ketuk peta atau hasil pencarian untuk melihat rute dan pilih **Tandai tujuan** untuk kembali bermain. **Rute** membingkai lintasan. GPS memakai A* pada komponen jalan terbesar, menghormati tag satu arah yang tersedia, mengutamakan jalan lebar dan menghitung ulang jika melenceng. Jalur dimulai dan berakhir di ruas terdekat. Saat jaringan terputus atau tujuan terlalu jauh, radar hanya menunjukkan arah ke titik. Gunakan hanya untuk game.
- Lebar di Jelajah disesuaikan untuk permainan. 353.416 segmen diperlebar, 116.401 tapak dipangkas dari sisi jalan, dan 766 tapak tidak digunakan setelah pemotongan. Data OSM dan model GLB untuk Atlas tetap asli. Lihat `public/streets/clearances.json`.

## Peta interaktif

- Tekan **M**, klik radar, atau pilih **Peta**. Geser, cubit, gunakan roda tetikus atau tombol + dan −. **Lokasi saya** kembali ke pemain. **Wilayah** menampilkan relief dan jaringan jalan. Garis putus-putus di peta wilayah mengikuti garis luar kabupaten yang disederhanakan.
- Tekan **21 kecamatan** untuk melihat daftar tujuan atau pilih **Mal** dan **Pasar**. Gulir daftar pintasan untuk melihat lokasi lain. Ketuk label atau titik kosong untuk memilih tujuan. Pilih **Tandai tujuan** atau **Pindah ke jalan terdekat**. Saat berpindah ke tempat khusus, pemain tiba di titik pandang yang dipilih untuk area itu. Batas wilayah dan titik akses memakai data OSM. Titik akses kecamatan merupakan acuan dalam game.
- **Pasar Alun-Alun** menghadirkan 10 lapak kuliner rekaan di alun-alun kota. Berjalanlah mendekati meja, lalu tekan **B** atau tombol **Beli**. Saldo awal Rp20.000. Jika uang kurang, tombol menampilkan menu. Harga dan lapak bersifat fiktif. Pilih Pasar Kebonpolo untuk melihat lokasi pasar yang tercatat di OSM.
- Artos Mall, Plaza Muntilan dan Masjid Agung Kauman mengikuti tapak OSM. Bentuk atap, fasad, hiasan dan perkiraan tinggi ditambahkan saat dimainkan. Detail ini hanya tersedia di mode Jelajah. Mal belum memiliki interior. Kebun dan vegetasi otomatis mengikuti area penggunaan lahan yang tersedia.
- Warga dan kendaraan menggunakan sambungan antarsegmen jalan, menunggu saat terhalang dan mempertahankan posisi saat petak diperbarui. Jumlah aktif dibatasi, terutama pada mode Ringan. Sebagian jalan buntu atau data terputus dapat membuat kendaraan berhenti.

## Interaksi di Jelajah

- Mulai di Magelang. Di versi offline dari Borobudur, pilih **M → Magelang**. Gunakan **A** ke sisi jalan untuk mendekati motor merah atau lanjut sepanjang trotoar menuju angkot hijau. Tombol aksi muncul saat sudah dekat dan tidak ada tembok di antaranya.
- **E** menyapa warga. **Tahan R 1,2 detik** untuk merampok warga dalam game. Lepaskan sebelum penuh untuk membatalkan. Warga yang sudah dirampok di area itu tidak memberikan uang lagi.
- **G** mengambil motor, angkot atau mobil terdekat, termasuk kendaraan lalu lintas. **W** maju, **A/D** belok, **S** rem lalu mundur. Lepaskan gas dan tekan **F** untuk turun saat sudah pelan. Harus ada ruang di sisi kendaraan. **G** untuk naik lagi. Saat jalan kaki, **F** memanggil motor sendiri jika ada ruang. Di HP gunakan tombol yang muncul di layar dan joystick.
- Mengambil kendaraan orang atau merampok memicu pengejaran. Saat DICARI, polisi mengikuti jejak pemain dan pindah lewat peta dikunci. Tertangkap berarti uang disita dan kembali ke Magelang. Saldo disimpan di perangkat jika penyimpanan lokal diizinkan. Misi kurir terpisah.
- Di Jelajah, tabrakan menggunakan jejak lingkaran sepanjang kendaraan dan pengecekan lintasan bertahap. Bentuk fisik mendekati geometri visual. Pengejaran dan animasi benturan masih sederhana.

## Cara main

- Pilih **M → Pajeksan** atau buka `/?lokasi=Pajeksan` untuk melihat area permukiman di dekat Malioboro. Di menu M, pilih kategori jalan untuk menelusuri 2.285 nama jalan. Sebuah jalan bisa punya beberapa hasil di bagian peta yang berbeda.
- **Bangunan sekitar** menampilkan hingga 32 bangunan terdekat dalam area aktif. Pilih salah satu untuk melihat detail yang tercatat dan tautan OSM. Denah mengikuti tapak yang dipetakan. Tinggi, bentuk dan arah atap, material, warna, lebar jalan, arah lalu lintas dan lajur memakai atribut yang tersedia serta perkiraan saat datanya kosong. Lihat `public/streets/attributes.json` untuk jumlah atribut pada way sumber.
- Tabrakan dengan pemain bisa membuat pejalan kaki mundur dan mengangkat tangan, pengendara motor oleng, serta angkot melambat. Respons dipengaruhi kecepatan relatif dan karakter kembali ke rutenya setelah jeda singkat.


- Kunjungi Candi Borobudur lewat `/?lokasi=Borobudur` atau pilih Borobudur dari menu M. Jelajah-Jawa.html offline langsung membuka candi. Seret panorama untuk berputar, lalu tekan Jalan kaki dan maju lurus untuk naik. Ke stupa dan Ke pelataran memindahkan pemain. Motor bisa digunakan di luar area pejalan kaki.
- Candi adalah model artistik yang dibuat saat game atau Atlas berjalan oleh borobudur.js. Enam teras berundak, tiga teras bundar dan 72 stupa berlubang memakai geometri berulang. Halaman diratakan pada medan SRTM dan ornamen batu disederhanakan. Model rinci tidak tertanam di GLB dasar.


- Buka halaman utama untuk mulai di Alun-Alun Magelang. Gunakan WASD atau panah, Shift untuk lari atau gas, F untuk naik/turun motor. Seret layar untuk melihat sekitar. Di HP tahan Gas untuk maju, belok dengan joystick, lalu tahan Rem untuk berhenti. Tarik joystick ke belakang tanpa menekan Gas untuk mundur.
- Tekan M atau tombol Peta untuk pindah daerah, cari usaha dan fasilitas atau tandai tujuan. Garis biru mengikuti jaringan jalan saat terhubung. Pindah menempatkan pemain di jalan terdekat. Coba juga URL `/?lokasi=Malioboro`.
- Tombol matahari mengganti waktu. Menu ☰ mengatur grafis dan suara. Mode Hemat memakai radius sekitar 96 m, Ringan dan Seimbang 124 m dan Detail 192 m. Di candi radiusnya 176 m dan 228 m. Detail mempertahankan skala render dengan batas 3,6 juta piksel. Ringan memakai maksimal 890 ribu piksel, skala adaptif 88–100% dan pemulihan otomatis. Hemat membatasi layar 3D hingga 480 ribu piksel dan mematikan peta bayangan. Otomatis memilih profil sesuai perkiraan memori, jumlah inti dan input sentuh, lalu menurunkan kualitas jika laju bingkai rendah.
- Pilih Misi Jalan Pulang lewat menu atau `/?mode=misi`. Ambil pesanan dengan berjalan kaki ke gerobak kanan, naik motor mengikuti tikungan, lalu turun dan antar ke gerobak tujuan.
- Untuk bermain offline, ekstrak ZIP. Buka Jelajah-Jawa.html untuk peta atau Lintas-Jawa.html untuk misi. Atlas memerlukan server HTTP beserta folder map.
- Data jelajah di public/streets mencakup 375 bagian peta, 540.769 tapak bangunan, 455.618 segmen jalan dan 12.588 entri tempat termasuk 1.222 entri kategori shop. Beberapa geometri sangat pendek atau rusak dikeluarkan saat konversi. PBF lokal, daftar CSV, GeoJSON dan contoh spanduk ada di public/data. Lihat BACA.txt untuk cakupan dan sumber.
- Banyak lokasi belum dipetakan. Bentuk fasad, warna, dekorasi, gerobak, penempatan papan dan contoh spanduk merupakan ilustrasi. Nama dan jam buka mengikuti data yang tersedia. Reaksi terhadap benturan memakai animasi sederhana. Sebagian dekorasi dapat ditembus. Hanya sebagian rumah yang bisa dimasuki. Persimpangan, jembatan, akses privat, larangan belok dan lalu lintas belum disimulasikan sepenuhnya. Kinerja dan detail bergantung pada perangkat.

## Pengembangan

Paket Android dan Windows dibuat di Linux setelah build web dengan `npm run ports`. Pasang Go, zip, Python 3.12, JDK 17+, Android SDK platform 35 dan build-tools 35.0.0. Atur BUILD_TOOLS ke direktori build-tools/35.0.0 dan ANDROID_JAR ke platforms/android-35/android.jar. Skrip membuat kunci uji lokal di ~/.local/share/lintas-jawa jika XDG_DATA_HOME tidak disetel. Kunci uji ini hanya untuk pengembangan. Simpan kunci yang sama untuk memasang versi uji berikutnya tanpa menghapus aplikasi.

Jalankan `npm ci`, lalu `npm run dev` di nusantara dengan Node 22.12+ dan npm. `npm run build` membuat versi HTTP di dist serta kedua file HTML mandiri. Sajikan dist di server statis. Untuk membuat ulang data jalan dari berkas yang disertakan, pasang `pip install -r tools/requirements.txt` di lingkungan virtual Python 3.12 lalu jalankan `python tools/streets.py public/data/local.osm.pbf public/data/semua.csv`, `python tools/roads.py`, `python tools/corridors.py`, `python tools/rice.py`, lalu `python tools/landscape.py /lokasi/h.gz` dengan berkas elevasi S08E110 terkompresi sebelum build. Jalankan corridors.py hanya setelah membuat ulang petak asli dengan streets.py. Skrip ini menimpa petak permainan dan membuat graph GPS baru.

Peta region.webp dirender dari OSM dan SRTM memakai tools/overview.py. Tekstur CC0 [Poly Haven](https://polyhaven.com/license) dikonversi ke WebP. Lihat nama aset di public/art dan pola URL https://polyhaven.com/a/asphalt_02. Tekstur facades.webp merupakan ilustrasi buatan AI. Model jalan dan karakter dibuat lewat kode. Three.js memakai lisensi MIT, lihat node_modules/three/LICENSE.

## Atlas 3D Magelang–Yogyakarta

Pilih **☰ → Atlas geografis** atau buka `atlas.html`. Pilih lokasi, seret untuk memutar, geser dengan tombol kanan mouse atau dua jari, gunakan roda mouse atau cubit untuk zoom. Atlas memuat maksimal sembilan bagian sekitar kamera.

### Impor ke editor 3D

Salin seluruh folder `public/map/`. Coba impor `0_0.glb` (Magelang) sebagai glTF 2.0. Untuk merakit dunia, baca `index.json`, muat setiap `tiles[].file` sekali lalu set posisi root ke (x, 0, z) sesuai manifest dalam sistem Y-up. Gunakan skala 1 unit = 1 meter. Jangan pusatkan ulang tiap model. Untuk Blender setelah konversi sumbu otomatis glTF, posisi root menjadi (x, -z, 0). Dukungan Sky Dive belum dikonfirmasi.

Setiap bagian 2 × 2 km. Titik acuan sekitar Alun-Alun Magelang. Rumus lokal X = (longitude − origin[0]) × metersPerDegree[0], Z = (origin[1] − latitude) × metersPerDegree[1]. Y adalah elevasi meter. Nama layer terrain, road, building, water dan rail sesuai ketersediaan. Warna berasal dari atribut vertex. Angka road, rail dan water dalam counts adalah jumlah segmen sumber. Bangunan dihitung per garis tertutup. Posisi tujuan di places adalah perkiraan pusat lokasi.

### Sumber dan batasan

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), ekstrak Jawa dari [Geofabrik](https://download.geofabrik.de/asia/indonesia/java.html). Gunakan ODbL untuk basis data turunan OSM dan pertahankan atribusi saat membagikan.
- Elevasi [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) skadi S08E110, data SRTM NASA/USGS, resolusi sekitar 30 m diinterpolasi pada grid 25 m.
- Atlas GLB mencakup 375 bagian, termasuk 340 petak yang beririsan dengan batas Kabupaten Magelang pada relasi OSM 9686814 (Q10621). Sebagian petak turut mencakup wilayah tetangga. Hanya fitur way yang dipilih. Tidak ada relasi multipolygon, tekstur foto, interior, lalu lintas, collider atau navigasi. Bangunan mengikuti medan, tinggi dari height atau 3,3 m per lantai (default satu lantai). Lebar jalan diestimasi dari kelas. Sungai berupa pita. Jembatan dan terowongan belum dipisah secara vertikal. Di lereng curam sebagian jalan bisa tertutup medan.
- Segmen ditempatkan menurut titik tengah dan bangunan menurut simpul pertama. Muat bagian tetangga di perbatasan. Jangan gunakan untuk navigasi nyata.

### Regenerasi

Dari nusantara dengan Python 3.12 dan osmium-tool 1.18 dalam PATH, gunakan direktori kerja baru untuk unduhan. Ekstrak latest berubah seiring waktu.

```sh
work=$(mktemp -d)
python -m venv "$work/venv"
. "$work/venv/bin/activate"
pip install -r tools/requirements.txt
curl -fL https://download.geofabrik.de/asia/indonesia/java-latest.osm.pbf -o "$work/java.osm.pbf"
curl -fL https://s3.amazonaws.com/elevation-tiles-prod/skadi/S08/S08E110.hgt.gz -o "$work/h.gz"
osmium extract -b 109.975,-7.845,110.555,-7.205 "$work/java.osm.pbf" -o "$work/local.osm.pbf"
osmium getid -r "$work/local.osm.pbf" r9686814 -o "$work/border.osm.pbf"
osmium export "$work/border.osm.pbf" -f geojson -o "$work/boundary.geojson"
python tools/convert.py "$work/local.osm.pbf" "$work/h.gz" public/map "$work/boundary.geojson"
python tools/hubs.py
python tools/verify.py public/map
cp "$work/local.osm.pbf" public/data/local.osm.pbf
python public/data/exportpoi.py.txt
python tools/streets.py "$work/local.osm.pbf" public/data/semua.csv
python tools/roads.py
python tools/corridors.py
python tools/rice.py
python tools/landscape.py "$work/h.gz"
python tools/overview.py
npm test
npm run build
```

Jika mode Ringan mendeteksi delapan frame berturut-turut lebih lambat dari 100 ms, game menonaktifkan peta bayangan. Mengganti mode lewat menu mengaktifkan kembali peta bayangan.
