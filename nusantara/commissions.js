import { photoStops } from "./downtown.js";

// Use the actual stall names, rather than retaining scene objects across tile refreshes.
export function shopping(stalls, round) {
  const menus = [
    [0, 7, 4],
    [2, 3, 6],
    [5, 1, 8],
    [9, 0, 2],
    [6, 7, 8],
    [3, 4, 1],
  ];
  const list = menus[round % menus.length].map((i) => stalls[i].name);
  const items = new Set(list);
  return {
    kind: "errand",
    pay: 38000,
    time: 55,
    items,
    client: { x: -22.6, z: 35.35, name: "Bu Ratih" },
    collect(name) {
      if (!items.delete(name)) return false;
      if (!items.size && this.time > 0) this.pay += 7000;
      return true;
    },
    advance(dt) {
      if (items.size) this.time = Math.max(0, this.time - dt);
    },
    closest(x, z, sites) {
      if (!items.size) return this.client;
      return sites
        .filter((s) => items.has(s.name))
        .sort(
          (a, b) => Math.hypot(x - a.x, z - a.z) - Math.hypot(x - b.x, z - b.z),
        )[0];
    },
  };
}

const stories = [
  [
    ["Menara Air", false],
    ["Liong Hok Bio", true],
    ["Tugu Jogja", true],
  ],
  [
    ["Malioboro", false],
    ["Benteng Vredeburg", false],
    ["Pecinan", true],
  ],
  [
    ["Terminal Muntilan", false],
    ["Pasar Tempel", false],
    ["Jogja City Mall", true],
  ],
];
export function assignment(round) {
  const shots = stories[round % stories.length].map(([name, night]) => ({
    ...photoStops.find((s) => s.name === name),
    night,
  }));
  return {
    kind: "report",
    pay: 65000,
    shots,
    shoot(stop, night, yaw) {
      const shot = shots[0];
      if (!shot) return "";
      if (shot.name !== stop?.name)
        return "Cari " + shot.name + " di Ikon kota";
      if (shot.night !== night)
        return (
          "Ubah ke " + (shot.night ? "malam" : "siang") + " lewat ikon matahari"
        );
      if (Math.cos(yaw - shot.yaw) < 0.79)
        return "Arahkan kamera ke " + shot.name;
      shots.shift();
      return shots.length
        ? "Masuk liputan · lanjut ke " + shots[0].name
        : "Liputan selesai · +Rp65.000";
    },
  };
}
