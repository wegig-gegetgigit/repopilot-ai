// Coordinates are in the same local metre grid as public/streets/0_0.bin.
// These are viewing positions, not surveyed entrances or the landmark centres.
export const viewpoints = [
  {
    name: "Menara Air",
    inscription: "Menara air Alun-Alun yang dijuluki Kompor Raksasa.",
    x: -8.2,
    z: 9.5,
    yaw: -0.545,
    tilt: 0.56,
  },
  {
    name: "Liong Hok Bio",
    inscription:
      "Kelenteng di Jalan Pemuda. Coba lihat lampionnya pada malam hari.",
    x: 153.1,
    z: 113.6,
    yaw: -3.06,
    tilt: 0.35,
  },
  {
    name: "Pecinan",
    inscription:
      "Deretan ruko dan kanopi di Jalan Pemuda. Nama toko dalam game adalah rekaan.",
    x: 190.55,
    z: 180.2,
    yaw: 0.14,
    tilt: 0.16,
  },
  {
    name: "Gerbang Alun-Alun",
    inscription: "Lihat air mancur dari sisi timur Alun-Alun.",
    x: 143,
    z: 37,
    yaw: 1.28,
    tilt: 0.32,
  },
  {
    name: "Kauman",
    inscription: "Susuri trotoar di depan ruko dekat Masjid Agung Kauman.",
    x: -23.6,
    z: -13.2,
    yaw: 0.91,
    tilt: 0.23,
  },
];
export const shrineId = 704560221;
// Way ID, index of facade edge, sign slot. Never depend on camera direction.
export const shops = new Map([
  [1091404504, [0, 0]],
  [1091404505, [0, 1]],
  [1091404506, [4, 2]],
  [704560220, [3, 3]],
  [704560219, [3, 4]],
  [704560218, [3, 5]],
  [704560217, [3, 6]],
  [530271379, [1, 7]],
  [530271380, [1, 8]],
  [530271414, [1, 9]],
  [1094460493, [2, 10]],
  [1094460494, [1, 11]],
  [530271361, [8, 12]],
]);
