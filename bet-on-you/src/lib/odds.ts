/**
 * The odds on someone reaching their dream. Their answers set the opening price,
 * then two things move it: how they've been doing lately, and how much of the road
 * they've really walked. A game score, not a forecast.
 */
import type { Level } from "./ai/types";
import { addDays, diffDays } from "./dates";
import { formRating, scheduledLegs, type Days } from "./engine";
import { stopDay } from "./road";
import type { DateKey, Goal, Rules } from "./types";

/* ---------- The questions ---------- */

export interface OddsAnswers {
  leap: "step" | "big" | "scary" | "";
  before: "first" | "stopped" | "partway" | "";
  corner: "alone" | "told" | "together" | "";
  want: "nice" | "really" | "all" | "";
}
export const NO_ANSWERS: OddsAnswers = { leap: "", before: "", corner: "", want: "" };

/** How far each answer moves the opening price. Above nought shortens it. */
type Options<T> = { value: Exclude<T, "">; label: string; pull: number }[];
export const ODDS_QUESTIONS: { [K in keyof OddsAnswers]: { ask: string; options: Options<OddsAnswers[K]> } } = {
  leap: { ask: "How big a leap is this for you?", options: [{ value: "step", label: "A step up", pull: 0.3 }, { value: "big", label: "A big leap", pull: 0 }, { value: "scary", label: "It scares me", pull: -0.3 }] },
  before: { ask: "Have you gone for it before?", options: [{ value: "first", label: "First time", pull: 0 }, { value: "stopped", label: "Tried and stopped", pull: -0.12 }, { value: "partway", label: "Got part of the way", pull: 0.15 }] },
  corner: { ask: "Who's in your corner?", options: [{ value: "alone", label: "Just me", pull: -0.14 }, { value: "told", label: "Someone knows", pull: 0.1 }, { value: "together", label: "Someone's doing it too", pull: 0.2 }] },
  want: { ask: "How much do you want it?", options: [{ value: "nice", label: "It'd be nice", pull: -0.25 }, { value: "really", label: "I really want it", pull: 0.08 }, { value: "all", label: "Nothing's stopping me", pull: 0.25 }] },
};
const LEVEL_PULL: Record<Level, number> = { new: -0.22, some: 0.06, strong: 0.28 };

const lift = (chance: number) => Math.log(chance / (1 - chance));
const drop = (x: number) => 1 / (1 + Math.exp(-x));
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Nobody opens as the favourite, and nobody opens as a no-hoper. */
export const OPENING_RANGE = [0.04, 0.25] as const;
/** For goals placed before the questions existed. */
export const USUAL_OPENING = 0.1;

export function openingChance(answers: OddsAnswers, level: Level, hoursAWeek: number): number {
  const pull = (Object.keys(ODDS_QUESTIONS) as (keyof OddsAnswers)[]).reduce(
    (sum, k) => sum + (ODDS_QUESTIONS[k].options.find((o) => o.value === answers[k])?.pull ?? 0),
    LEVEL_PULL[level] + (hoursAWeek >= 5 ? 0.1 : hoursAWeek < 2 ? -0.1 : 0),
  );
  return clamp(drop(lift(USUAL_OPENING) + pull), ...OPENING_RANGE);
}

/* ---------- The price ---------- */

const LADDER: [number, number][] = [
  [50, 1], [40, 1], [33, 1], [28, 1], [25, 1], [22, 1], [20, 1], [18, 1], [16, 1], [14, 1], [12, 1], [11, 1],
  [10, 1], [9, 1], [8, 1], [7, 1], [6, 1], [11, 2], [5, 1], [9, 2], [4, 1], [7, 2], [3, 1], [5, 2], [9, 4], [2, 1], [7, 4], [13, 8],
  [6, 4], [11, 8], [5, 4], [11, 10], [1, 1], [10, 11], [4, 5], [8, 11], [4, 6], [4, 7], [1, 2],
  [4, 9], [2, 5], [4, 11], [1, 3], [2, 7], [1, 4], [1, 5], [1, 6], [1, 8], [1, 10],
];

export interface Price {
  label: string;
  /** Position on the ladder. Higher means shorter odds. */
  rung: number;
  /** Shorter than evens. */
  favourite: boolean;
  /** What a bookie would call them. */
  standing: string;
}

const implied = ([a, b]: [number, number]) => b / (a + b);
const EVENS = LADDER.findIndex(([a, b]) => a === b);
export const TOP_RUNG = LADDER.length - 1;
/** Where the favourite's end of the ladder starts, out of 1. */
export const FAVOURITE_AT = (EVENS + 1) / TOP_RUNG;

export function priceFor(chance: number): Price {
  const rung = LADDER.reduce((best, step, i) => (Math.abs(implied(step) - chance) < Math.abs(implied(LADDER[best]) - chance) ? i : best), 0);
  return priceAt(rung);
}

/** The price on one rung of the ladder. */
export function priceAt(rung: number): Price {
  const [a, b] = LADDER[rung];
  const real = implied(LADDER[rung]);
  return {
    label: a === b ? "EVS" : `${a}/${b}`,
    rung,
    favourite: rung > EVENS,
    standing: real >= 0.75 ? "Red-hot favourite" : rung > EVENS ? "The favourite" : real >= 0.3 ? "Closing in" : real >= 0.13 ? "Contender" : "Outsider",
  };
}

/* ---------- How it moves ---------- */

/** Lately: a perfect run is worth this much more than a new starter's form. */
const FORM_PULL = 1.6;
/** Steady form for someone with no history yet. It leaves the price alone. */
const NEW_FORM = 0.35;
/** The road itself. It counts for little early on and most of all near the end. */
const ROAD_PULL = 3;

/** One goal's days, without anyone else's legs in them. */
const onlyFor = (goal: Goal, days: Days): Days =>
  Object.fromEntries(Object.entries(days).filter(([d]) => d >= goal.startsOn).map(([d, log]) => [d, { ...log, legs: log.legs.filter((l) => l.goalId === goal.id) }]));

export interface Journey {
  done: number;
  /** Every step on the road, missed ones included. */
  total: number;
  /** Steps still ahead, today's unticked ones included. */
  left: number;
}

export function journeyFor(goal: Goal, days: Days, today: DateKey): Journey {
  const end = addDays(goal.startsOn, stopDay(3, goal.months ?? 12) - 1);
  let done = 0;
  let total = 0;
  let left = 0;
  for (let i = 0, n = diffDays(goal.startsOn, end > today ? end : today); i <= n; i++) {
    const d = addDays(goal.startsOn, i);
    const legs = days[d]?.legs.filter((l) => l.goalId === goal.id) ?? (d > today ? scheduledLegs([goal], d) : []);
    const ticked = legs.filter((l) => l.doneAt).length;
    done += ticked;
    if (d <= end) total += legs.length;
    if (d >= today && d <= end) left += legs.length - ticked;
  }
  return { done, total, left };
}

export interface Odds extends Journey {
  goal: Goal;
  opening: Price;
  price: Price;
  /** Where it closed last night. */
  last: Price;
  /** The price as it stood at the end of a day. */
  on: (date: DateKey) => Price;
}

export function oddsFor(goal: Goal, days: Days, rules: Rules, today: DateKey): Odds {
  const mine = onlyFor(goal, days);
  const journey = journeyFor(goal, mine, today);
  const opening = goal.opening ?? USUAL_OPENING;
  const ticks = Object.values(mine).map((log) => ({ date: log.date, done: log.legs.filter((l) => l.doneAt).length }));
  const on = (date: DateKey) => {
    if (date < goal.startsOn) return priceFor(opening);
    const done = ticks.reduce((n, t) => n + (t.date <= date ? t.done : 0), 0);
    const walked = journey.total ? Math.min(1, done / journey.total) : 0;
    const form = formRating(mine, rules, date, today) / 100;
    return priceFor(drop(lift(opening) + FORM_PULL * (form - NEW_FORM) + ROAD_PULL * walked ** 2));
  };
  return { ...journey, goal, opening: priceFor(opening), price: on(today), last: on(addDays(today, -1)), on };
}
