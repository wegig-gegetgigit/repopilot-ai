// Long-distance missions are enabled by actual playable map data, never a fake destination.
export const isCargoJob = (kind) => kind === "cargo" || kind === "cargo-temanggung";
export function deliveryJob(kind, places) {
  if (kind === "cargo") {
    return { kind, pay: 85000, destination: "Artos Mall", points: [[678, 2961]] };
  }
  const target = places?.Temanggung;
  if (kind !== "cargo-temanggung" || !Array.isArray(target) ||
      target.length !== 2 || !target.every(Number.isFinite)) return null;
  return { kind, pay: 210000, destination: "Temanggung", points: [[...target]] };
}
export function cargoArrival(job, distance, ride, speed, vehicle, wanted) {
  if (!isCargoJob(job?.kind) || !Number.isFinite(distance) || distance >= 20) return false;
  if (job.kind === "cargo-temanggung")
    return !wanted && ride && vehicle === "van" && Number.isFinite(speed) && Math.abs(speed) < 1;
  return !ride || (Number.isFinite(speed) && Math.abs(speed) < 1);
}
