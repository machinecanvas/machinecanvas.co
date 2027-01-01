import type { PlannedLeg } from "./ai/types";

export const HORIZONS = [3, 6, 12, 24].map((n) => ({ value: n, label: n < 12 ? `${n} months` : n === 12 ? "1 year" : `${n / 12} years` }));

const when = (part: number, months: number) => {
  if (months <= 3) return `Week ${Math.round(part * months * (52 / 12))}`;
  const n = Math.round(part * months);
  return n % 12 ? `Month ${n}` : `Year ${n / 12}`;
};

/** The road has four equal stretches, each ending at a stop. The last stop is the dream. */
export const STRETCHES = [0, 1, 2, 3];
const MONTH_DAYS = 365 / 12;

export const stretchOn = (daysIn: number, months: number) =>
  Math.min(3, Math.max(0, Math.floor((daysIn / (months * MONTH_DAYS)) * 4)));

/** Days from the start to the end of a stretch. */
export const stopDay = (stretch: number, months: number) => Math.round(((stretch + 1) / 4) * months * MONTH_DAYS);

/** The big stops between today and the dream, evenly spaced, with the dream last. */
export function roadStops(road: string[], dream: string, months: number, daysIn = 0) {
  const stops = [...road, dream];
  const here = stretchOn(daysIn, months);
  return stops.map((title, i) => ({ title, when: when((i + 1) / stops.length, months), here: i === here, past: i < here }));
}

/** What their steps add up to by the end. */
export const hoursBy = (legs: Pick<PlannedLeg, "minutes" | "days" | "phase">[], months: number) =>
  Math.round((legs.reduce((n, l) => n + l.minutes * l.days.length * (l.phase === undefined ? 1 : 0.25), 0) * months * (52 / 12)) / 60);
