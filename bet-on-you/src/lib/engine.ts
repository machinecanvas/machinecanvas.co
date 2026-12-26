/**
 * The rules of the game, as pure functions: what lands a day, what pays out,
 * how the streak holds and how the price moves. No React, no storage, no clock.
 */
import { addDays, diffDays, weekday } from "./dates";
import { stretchOn } from "./road";
import type { DateKey, DayLeg, DayLog, Goal, Leg, Rewards, Rules, Tier, Voucher } from "./types";

export type Days = Record<DateKey, DayLog>;
export type DayStatus = "won" | "part" | "miss" | "rest" | "open" | "upcoming";

/* ---------- Building days ---------- */

/** The steps for the stretch of road a goal is on that day. */
export function legsOn(goal: Goal, date: DateKey): Leg[] {
  const stretch = stretchOn(diffDays(goal.startsOn, date), goal.months ?? 12);
  return goal.legs.filter((l) => l.phase === undefined || l.phase === stretch);
}

export function scheduledLegs(goals: Goal[], date: DateKey): DayLeg[] {
  const wd = weekday(date);
  return goals
    .filter((g) => !g.archived && g.startsOn <= date)
    .flatMap((g) =>
      legsOn(g, date)
        .filter((l) => l.days.includes(wd))
        .map(({ id, goalId, title, minutes, effort, tip, starter }) => ({
          legId: id, goalId, title, minutes, effort, tip, starter, doneAt: null,
        })),
    );
}

/** Adds a log for every day up to today. Existing days are never touched. */
export function fillDays(days: Days, goals: Goal[], startDate: DateKey, today: DateKey): Days {
  const next = { ...days };
  for (let d = startDate; d <= today; d = addDays(d, 1)) {
    next[d] ??= { date: d, legs: scheduledLegs(goals, d), placedAt: null };
  }
  return next;
}

/** Re-reads the schedule for one day after a goal changed, keeping finished legs. */
export function rebuildDay(log: DayLog | undefined, goals: Goal[], date: DateKey): DayLog {
  const done = new Map((log?.legs ?? []).filter((l) => l.doneAt).map((l) => [l.legId, l]));
  const fresh = scheduledLegs(goals, date).map((l) => {
    const prev = done.get(l.legId);
    done.delete(l.legId);
    return prev ? { ...l, doneAt: prev.doneAt } : l;
  });
  return { date, legs: [...done.values(), ...fresh], placedAt: log?.placedAt ?? null };
}

/* ---------- One day ---------- */

const share = (total: number, pct: number) => Math.max(1, Math.ceil((total * pct) / 100 - 1e-9));

export interface DayProgress {
  total: number;
  done: number;
  /** Legs needed to land the day. */
  need: number;
  /** Legs needed for the smaller reward, or null when there's no room for one. */
  cashoutNeed: number | null;
  minutes: number;
  /** The last leg the day needs: the near miss. */
  oneAway: boolean;
}

export function dayProgress(log: DayLog | undefined, rules: Rules): DayProgress {
  const legs = log?.legs ?? [];
  const total = legs.length;
  const done = legs.filter((l) => l.doneAt).length;
  const need = total ? share(total, rules.dailyPct) : 0;
  const cash = total ? share(total, rules.cashoutPct) : 0;
  return {
    total,
    done,
    need,
    cashoutNeed: cash > 0 && cash < need ? cash : null,
    minutes: legs.reduce((sum, l) => sum + l.minutes, 0),
    oneAway: total > 1 && done > 0 && need - done === 1,
  };
}

export function dayStatus(log: DayLog | undefined, rules: Rules, date: DateKey, today: DateKey): DayStatus {
  if (date > today) return "upcoming";
  const p = dayProgress(log, rules);
  if (!p.total) return "rest";
  if (p.done >= p.need) return "won";
  if (date === today) return "open";
  return p.cashoutNeed && p.done >= p.cashoutNeed ? "part" : "miss";
}

/* ---------- Streak ---------- */

/**
 * Landed days in a row. Rest days and part-landed days hold the streak without
 * growing it; only a missed day ends it. Today can add to it but never break it.
 */
export function currentStreak(days: Days, rules: Rules, today: DateKey): number {
  let streak = 0;
  for (let d = today; days[d]; d = addDays(d, -1)) {
    const s = dayStatus(days[d], rules, d, today);
    if (s === "won") streak++;
    else if (s === "miss") break;
  }
  return streak;
}

export function bestStreak(days: Days, rules: Rules, today: DateKey): number {
  let best = 0;
  let run = 0;
  for (const d of Object.keys(days).filter((k) => k <= today).sort()) {
    const s = dayStatus(days[d], rules, d, today);
    if (s === "won") best = Math.max(best, ++run);
    else if (s === "miss") run = 0;
  }
  return best;
}

/* ---------- Form and price ---------- */

const FORM_WINDOW = 21;
const FORM_DECAY = 0.88;
const PRIOR = { score: 0.35, weight: 2 };

function weightedForm(days: Days, asOf: DateKey, includeAsOf: boolean): number {
  let sum = PRIOR.score * PRIOR.weight;
  let weight = PRIOR.weight;
  for (let age = includeAsOf ? 0 : 1; age < FORM_WINDOW; age++) {
    const legs = days[addDays(asOf, -age)]?.legs ?? [];
    if (!legs.length) continue;
    const w = FORM_DECAY ** age;
    sum += w * (legs.filter((l) => l.doneAt).length / legs.length);
    weight += w;
  }
  return sum / weight;
}

/**
 * Form from 0 to 100: a recency-weighted completion rate plus a small streak
 * bonus. An unfinished today only counts once it helps, so mornings never sting.
 */
export function formRating(days: Days, rules: Rules, asOf: DateKey, today: DateKey): number {
  const base =
    asOf === today
      ? Math.max(weightedForm(days, asOf, true), weightedForm(days, asOf, false))
      : weightedForm(days, asOf, true);
  const bonus = (Math.min(currentStreak(days, rules, asOf), 14) / 14) * 0.08;
  return Math.round(Math.min(1, base + bonus) * 100);
}

const LADDER: [number, number][] = [
  [10, 1], [8, 1], [6, 1], [5, 1], [4, 1], [7, 2], [3, 1], [5, 2], [9, 4], [2, 1], [7, 4], [13, 8],
  [6, 4], [11, 8], [5, 4], [11, 10], [1, 1], [10, 11], [4, 5], [8, 11], [4, 6], [4, 7], [1, 2],
  [4, 9], [2, 5], [4, 11], [1, 3], [2, 7], [1, 4], [1, 5], [1, 6], [1, 8], [1, 10],
];

export interface Price {
  label: string;
  /** Position on the ladder. Higher means shorter odds. */
  rung: number;
  /** The chance the price implies, in percent. */
  implied: number;
}

export function priceFor(form: number): Price {
  const target = 0.1 + 0.82 * (form / 100);
  let rung = 0;
  LADDER.forEach(([a, b], i) => {
    const [x, y] = LADDER[rung];
    if (Math.abs(b / (a + b) - target) < Math.abs(y / (x + y) - target)) rung = i;
  });
  const [a, b] = LADDER[rung];
  return { label: a === b ? "EVS" : `${a}/${b}`, rung, implied: Math.round((b / (a + b)) * 100) };
}

export const OPENING_PRICE = priceFor(PRIOR.score * 100);

/* ---------- Weekly accumulator ---------- */

export interface Acca {
  start: DateKey;
  number: number;
  cells: { date: DateKey; status: DayStatus; done: number; total: number }[];
  won: number;
  need: number;
  partialNeed: number | null;
  /** Days still able to land, today included. */
  left: number;
}

/** Weeks run in blocks of seven from the first day, so nobody starts one short. */
export function accaFor(days: Days, goals: Goal[], rules: Rules, startDate: DateKey, date: DateKey, today: DateKey): Acca {
  const index = Math.max(0, Math.floor(diffDays(startDate, date) / 7));
  const start = addDays(startDate, index * 7);
  const cells = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    if (d > today) {
      const total = scheduledLegs(goals, d).length;
      return { date: d, status: (total ? "upcoming" : "rest") as DayStatus, done: 0, total };
    }
    const p = dayProgress(days[d], rules);
    return { date: d, status: dayStatus(days[d], rules, d, today), done: p.done, total: p.total };
  });
  const playable = cells.filter((c) => c.status !== "rest").length;
  // Rest days shrink the target, so a four-day plan can still win its week.
  const need = Math.min(rules.weeklyDays, playable);
  const partial = Math.min(rules.weeklyPartialDays, need - 1);
  return {
    start,
    number: index + 1,
    cells,
    won: cells.filter((c) => c.status === "won").length,
    need,
    partialNeed: partial >= 1 ? partial : null,
    left: cells.filter((c) => c.status === "open" || c.status === "upcoming").length,
  };
}

/* ---------- Payouts ---------- */

export const TIER_LABEL: Record<Tier, string> = {
  daily: "Daily payout",
  cashout: "Cash-out",
  weekly: "Weekly accumulator",
  weeklyPartial: "Weekly cash-out",
};

function settle(vouchers: Voucher[], rewards: Rewards, pair: [full: Tier, partial: Tier], date: DateKey, earned: Tier | null): Voucher[] {
  const mine = (v: Voucher) => v.earnedOn === date && pair.includes(v.tier);
  // Collected rewards are final. Uncollected ones follow the slip, so unticking
  // a leg takes one back and finishing the day upgrades the smaller one.
  const kept = vouchers.filter((v) => !mine(v) || v.claimedAt || v.tier === earned);
  if (!earned || !rewards[earned].name.trim()) return kept;
  if (kept.some((v) => mine(v) && (v.tier === earned || v.tier === pair[0]))) return kept;
  return [...kept, { id: `${earned}:${date}`, tier: earned, ...rewards[earned], earnedOn: date, claimedAt: null }];
}

export function settleVouchers(vouchers: Voucher[], rewards: Rewards, day: { date: DateKey; progress: DayProgress }, acca: Acca): Voucher[] {
  const { date, progress: p } = day;
  const daily: Tier | null = !p.total ? null
    : p.done >= p.need ? "daily"
    : p.cashoutNeed && p.done >= p.cashoutNeed ? "cashout"
    : null;
  const weekly: Tier | null = !acca.need ? null
    : acca.won >= acca.need ? "weekly"
    : acca.partialNeed && acca.won >= acca.partialNeed ? "weeklyPartial"
    : null;
  const afterDay = settle(vouchers, rewards, ["daily", "cashout"], date, daily);
  return settle(afterDay, rewards, ["weekly", "weeklyPartial"], acca.start, weekly);
}
