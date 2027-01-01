import { toKey } from "./dates";
import { dayStatus, type Days } from "./engine";
import type { Ritual } from "./ritual";
import type { DateKey, Rules, Sign } from "./types";

export const POINTS = { step: 10, day: 20, ritual: 50, daydream: 5, sign: 5 } as const;
/** Daydreams and signs stop paying after this many a day, so points stay about real life. */
export const DAILY_CAP = 3;

/** Worked out from what's saved, so un-ticking takes points back and nothing counts twice. */
export function pointsFor(s: { days: Days; rules: Rules; rituals: Ritual[]; daydreams: Record<DateKey, number>; signs: Sign[] }, today: DateKey): number {
  let points = 0;
  for (const [date, log] of Object.entries(s.days)) {
    points += log.legs.filter((l) => l.doneAt).length * POINTS.step;
    if (dayStatus(log, s.rules, date, today) === "won") points += POINTS.day;
  }
  points += s.rituals.filter((r) => r.stage === "done").length * POINTS.ritual;
  for (const n of Object.values(s.daydreams)) points += Math.min(n, DAILY_CAP) * POINTS.daydream;
  const perDay = new Map<DateKey, number>();
  for (const x of s.signs) {
    const day = toKey(new Date(x.at));
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  for (const n of perDay.values()) points += Math.min(n, DAILY_CAP) * POINTS.sign;
  return points;
}

const TITLES = ["Droplet", "Splash", "Puddle Jumper", "Stream", "River", "Rapids", "Big Wave", "Ocean"];

/** Points needed to reach a level: 0, 50, 150, 300, 500, and so on. */
export const levelStart = (level: number) => 25 * level * (level - 1);

export function levelFor(points: number) {
  let level = 1;
  while (points >= levelStart(level + 1)) level++;
  const from = levelStart(level);
  const to = levelStart(level + 1);
  return { level, title: TITLES[Math.min(level, TITLES.length) - 1], into: points - from, size: to - from };
}

/** One to win at each level, starting from level 2. */
export const HATS = [
  { id: "party", name: "Party hat", level: 2 },
  { id: "cap", name: "Cap", level: 3 },
  { id: "shades", name: "Shades", level: 4 },
  { id: "phones", name: "Headphones", level: 5 },
  { id: "bobble", name: "Bobble hat", level: 6 },
  { id: "top", name: "Top hat", level: 7 },
  { id: "crown", name: "Crown", level: 8 },
] as const;
export type HatId = (typeof HATS)[number]["id"];
