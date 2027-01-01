// Alternate casts by neighbourhood and spawn cycle. Slots stay stable during a conversation.
export const residents = [
  [
    "Pak Joko",
    "juru parkir",
    "Kalau cari parkir, sisakan jalan buat pejalan kaki.",
    "Angkot sering menepi. Pelankan motor dekat persimpangan.",
  ],
  [
    "Mbak Nisa",
    "penjahit",
    "Baru selesai antar pesanan kebaya.",
    "Di Pecinan banyak ruko. Coba lihat deretan kanopinya.",
  ],
  [
    "Mas Dimas",
    "kurir",
    "Sebentar, saya lagi cek alamat paket.",
    "Ada kiriman ke Artos. Coba cek Ekspedisi di menu misi.",
  ],
  [
    "Bu Sari",
    "pedagang",
    "Monggo, sudah sarapan belum?",
    "Kupat tahu dan dawet bisa dipesan di Pasar Alun-Alun.",
  ],
  [
    "Pak Hadi",
    "pensiunan",
    "Saya suka jalan pagi sebelum ramai.",
    "Menara Air di Magelang punya julukan Kompor Raksasa.",
  ],
  [
    "Ratri",
    "fotografer",
    "Cahayanya bagus buat foto hari ini.",
    "Pilih titik Ikon kota, lalu pakai kamera buat mengisi paspor.",
  ],
  [
    "Mas Wahyu",
    "pengemudi ojek",
    "Mau saya tunjukkan arah?",
    "Di Sleman ada penumpang menunggu ojek dekat sawah.",
  ],
  [
    "Bu Endah",
    "guru",
    "Saya sedang cari buku buat murid-murid.",
    "Coba ke Benteng Vredeburg kalau suka sejarah.",
  ],
  [
    "Pak Budi",
    "petani",
    "Baru pulang dari sawah, Mas.",
    "Pak Darto butuh bantuan angkut hasil panen di Magelang.",
  ],
  [
    "Mbak Fitri",
    "perawat",
    "Habis jaga. Mau cari minuman hangat dulu.",
    "Kalau capek lari, jalan sebentar sampai stamina pulih.",
  ],
  [
    "Mas Arif",
    "teknisi",
    "Lagi cek jalur buat besok pagi.",
    "Di simpang, cek dulu arah panah di aspal.",
  ],
  [
    "Sekar",
    "mahasiswi",
    "Aku lagi cari bahan tugas tentang kota tua.",
    "Coba lihat lampion Liong Hok Bio saat malam.",
  ],
];
export function castIndex(i, x, z, cycle = 0) {
  return (
    (i +
      4 * (Math.abs(Math.round(x / 300) + Math.round(z / 300) * 5) + cycle)) %
    residents.length
  );
}
