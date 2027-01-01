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

// Roadside views in the corridor. Existing hub names get a better arrival
// point without changing coordinates in the geographic export.
export const corridor = [
  {
    name: "Terminal Muntilan",
    x: 7240,
    z: 11303,
    yaw: -2.72,
    tilt: 0.15,
    inscription: "Deretan kios dan peron bus di belakang Jalan Pemuda.",
  },
  {
    name: "Pasar Tempel",
    x: 11753,
    z: 18749,
    yaw: -2.12,
    tilt: 0.22,
    inscription: "Pasar di tepi Jalan Magelang, dekat simpang arah Turi.",
  },
  {
    name: "Sleman City Hall",
    x: 15813,
    z: 26924,
    yaw: -0.99,
    tilt: 0.37,
    inscription: "Fasad mal di sisi timur Jalan Magelang.",
  },
  {
    name: "Jombor",
    x: 15865,
    z: 29916,
    yaw: -0.07,
    tilt: 0.14,
    inscription: "Terminal Jombor dekat Jalan Kebon Agung.",
  },
  {
    name: "Jogja City Mall",
    x: 15703.14,
    z: 30522.62,
    yaw: -1.66,
    tilt: 0.38,
    inscription: "Sisi Jalan Kutu Patran di barat kompleks mal.",
  },
  {
    name: "Tugu Jogja",
    x: 16458,
    z: 33845,
    yaw: -1.144,
    tilt: 0.54,
    inscription:
      "Tugu Pal Putih di simpang Jalan Diponegoro dan Jalan Margo Utomo.",
  },
  {
    name: "Malioboro",
    x: 16347.9,
    z: 34955,
    yaw: 0.55,
    tilt: 0.19,
    inscription: "Selasar dan deretan toko di sisi barat Jalan Malioboro.",
  },
  {
    name: "Benteng Vredeburg",
    x: 16305,
    z: 35751.1,
    yaw: -1.596,
    tilt: 0.32,
    inscription:
      "Jembatan dan gerbang barat benteng, dilihat dari arah Jalan Margo Mulyo.",
  },
];

// A stamp records the photographer's position, independent of camera direction.
export const photoStops = [...viewpoints, ...corridor];
export function photoStop(x, z) {
  let nearest = null,
    range = 12;
  for (const place of photoStops) {
    const d = Math.hypot(x - place.x, z - place.z);
    if (d <= range) {
      nearest = place;
      range = d;
    }
  }
  return nearest;
}
