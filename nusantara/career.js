// Persist completed transactions only. A reload never replays a mission reward.
const jobs = ["sprint", "market", "visit", "harvest", "cargo", "ojek"];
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
  const completed = Object.fromEntries(
    jobs.map((j) => [j, count(saved?.completed?.[j])]),
  );
  const visited = new Set(
    Array.isArray(saved?.visited)
      ? saved.visited.filter((v) => typeof v === "string").slice(0, 21)
      : [],
  );
  let best = count(saved?.best),
    persistent = Boolean(saved);
  function save() {
    try {
      storage.setItem(
        key,
        JSON.stringify({ cash, completed, visited: [...visited], best }),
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
    get districts() {
      return visited.size;
    },
    get cleared() {
      return jobs.filter((j) => completed[j] > 0).length;
    },
    get total() {
      return jobs.length;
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
      if (!jobs.includes(job.kind)) return;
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
      for (const j of jobs) completed[j] = 0;
      save();
    },
  };
}
