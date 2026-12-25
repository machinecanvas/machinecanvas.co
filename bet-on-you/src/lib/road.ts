import type { PlannedLeg } from "./ai/types";

export const HORIZONS = [3, 6, 12, 24].map((n) => ({ value: n, label: n < 12 ? `${n} months` : n === 12 ? "1 year" : `${n / 12} years` }));

const when = (part: number, months: number) => {
  if (months <= 3) return `Week ${Math.round(part * months * (52 / 12))}`;
  const n = Math.round(part * months);
  return n % 12 ? `Month ${n}` : `Year ${n / 12}`;
};

/** The big stops between today and the dream, evenly spaced, with the dream last. */
export function roadStops(road: string[], dream: string, months: number, daysIn = 0) {
  const stops = [...road, dream];
  const here = Math.min(stops.length - 1, Math.max(0, Math.floor((daysIn / (months * 30.4)) * stops.length)));
  return stops.map((title, i) => ({ title, when: when((i + 1) / stops.length, months), here: i === here, past: i < here }));
}

/** What their free time adds up to by the end. */
export const hoursBy = (legs: Pick<PlannedLeg, "minutes" | "days">[], months: number) =>
  Math.round((legs.reduce((n, l) => n + l.minutes * l.days.length, 0) * months * (52 / 12)) / 60);
