import { photoStops } from "./downtown.js";
const stops = new Set(photoStops.map((v) => v.name));
// Persist completed transactions only. A reload never replays a mission reward.
const jobs = [
  "sprint",
  "market",
  "visit",
  "harvest",
  "cargo",
  "ojek",
  "errand",
  "report",
  "cargo-temanggung",
];
const key = "lj-progress-v1";
const count = (n, fallback = 0) =>
  Number.isSafeInteger(n) && n >= 0 ? n : fallback;
export function career(storage) {
  let saved;
  try {
    saved = JSON.parse(storage.getItem(key));
  } catch {
    /* Local storage may be unavailable. */
  }
  let cash = count(saved?.cash, 20000);
  const available = new Set(jobs.filter((j) => j !== "cargo-temanggung"));
  const completed = Object.fromEntries(
    jobs.map((j) => [j, count(saved?.completed?.[j])]),
  );
  const visited = new Set(
    Array.isArray(saved?.visited)
      ? saved.visited.filter((v) => typeof v === "string").slice(0, 21)
      : [],
  );
  const stamps = new Set(
    Array.isArray(saved?.stamps)
      ? saved.stamps.filter((name) => stops.has(name))
      : [],
  );
  let best = count(saved?.best),
    persistent = Boolean(saved);
  function save() {
    try {
      storage.setItem(
        key,
        JSON.stringify({
          cash,
          completed,
          visited: [...visited],
          stamps: [...stamps],
          best,
        }),
      );
      persistent = true;
    } catch {
      persistent = false;
    }
  }
  if (!saved) save();
  return {
    get cash() {
      return cash;
    },
    get best() {
      return best;
    },
    get persistent() {
      return persistent;
    },
    get stamps() {
      return stamps.size;
    },
    stamped(name) {
      return stamps.has(name);
    },
    stamp(name) {
      if (!stops.has(name) || stamps.has(name)) return false;
      stamps.add(name);
      save();
      return true;
    },
    get districts() {
      return visited.size;
    },
    get cleared() {
      return [...available].filter((j) => completed[j] > 0).length;
    },
    get total() {
      return available.size;
    },
    enableCargoTemanggung(enabled) {
      if (enabled) available.add("cargo-temanggung");
      else available.delete("cargo-temanggung");
    },
    get completed() {
      return { ...completed };
    },
    balance(n) {
      cash = count(n, cash);
      save();
    },
    visit(name) {
      if (!visited.has(name)) {
        visited.add(name);
        save();
      }
    },
    reward(job) {
      if (!available.has(job.kind)) return;
      completed[job.kind]++;
      cash += count(job.pay);
      if (job.kind === "sprint") {
        const tenths = Math.max(1, Math.round((22 - job.time) * 10));
        best = best ? Math.min(best, tenths) : tenths;
      }
      save();
    },
    reset() {
      cash = 20000;
      best = 0;
      visited.clear();
      stamps.clear();
      for (const j of jobs) completed[j] = 0;
      save();
    },
  };
}

// One discovery point for the starting area, then one per district, photo stamp and job.
export function journeyScore(progress) {
  const points =
    1 +
    progress.districts +
    progress.stamps +
    Object.values(progress.completed).reduce((a, b) => a + b, 0);
  return { level: 1 + Math.floor(points / 5), points: points % 5 };
}
