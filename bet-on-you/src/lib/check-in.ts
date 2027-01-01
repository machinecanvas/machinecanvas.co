import { addDays, diffDays } from "./dates";
import { dayStatus, type Days } from "./engine";
import { stopDay, stretchOn } from "./road";
import type { DateKey, Goal, Leg, Rules } from "./types";

export type Feel = "hard" | "right" | "easy";
export const FEELS: { value: Feel; label: string }[] = [
  { value: "hard", label: "Too much" },
  { value: "right", label: "About right" },
  { value: "easy", label: "Too easy" },
];

/** A week after they started, then a week after each one. */
export const checkInDue = (startDate: DateKey | null, last: DateKey | null, today: DateKey) => !!startDate && !!today && today >= addDays(last ?? startDate, 7);

export interface WeekReview {
  landed: number;
  /** Days that had steps on them. */
  days: number;
  done: number;
  total: number;
  /** A step that came up at least twice and never got done. */
  stuck: { legId: string; title: string; starter: string } | null;
}

/** The seven days up to last night. Today isn't over, so it doesn't count. */
export function reviewWeek(days: Days, goals: Goal[], rules: Rules, today: DateKey): WeekReview {
  const logs = Array.from({ length: 7 }, (_, i) => days[addDays(today, -1 - i)]).filter((d) => d?.legs.length);
  const legs = logs.flatMap((d) => d.legs);
  const now = goals.filter((g) => !g.archived).flatMap((g) => current(g, today));
  const missed = now
    .map((leg) => ({ leg, seen: legs.filter((l) => l.legId === leg.id) }))
    .filter(({ leg, seen }) => seen.length >= 2 && seen.every((l) => !l.doneAt) && leg.title !== small(leg.starter))
    .sort((a, b) => b.seen.length - a.seen.length)[0]?.leg;
  return {
    landed: logs.filter((d) => dayStatus(d, rules, d.date, today) === "won").length,
    days: logs.length,
    done: legs.filter((l) => l.doneAt).length,
    total: legs.length,
    stuck: missed ? { legId: missed.id, title: missed.title, starter: small(missed.starter) } : null,
  };
}

/** A starter written as a step: no full stop. */
export const small = (starter: string) => starter.trim().replace(/\.$/, "");
export const SMALL_MINUTES = 2;

const stretch = (g: Goal, today: DateKey) => stretchOn(diffDays(g.startsOn, today), g.months ?? 12);
const current = (g: Goal, today: DateKey) => g.legs.filter((l) => l.phase === undefined || l.phase === stretch(g, today));

const five = (n: number) => Math.round(n / 5) * 5;
function minutes(now: number, feel: Feel): number {
  // Something already tiny stays tiny.
  if (feel === "hard") return now <= 5 ? now : Math.max(5, Math.min(now - 5, five(now * 0.7)));
  if (feel === "easy") return Math.min(180, Math.max(five(now) + 5, five(now * 1.25)));
  return now;
}

/** The legs for the weeks ahead, fitted to how last week felt. Stretches already walked are left alone. */
export function tune(goal: Goal, feel: Feel, swap: string | null, today: DateKey): Leg[] {
  const here = stretch(goal, today);
  return goal.legs.map((l) => {
    if (l.phase !== undefined && l.phase < here) return l;
    if (l.id === swap) return { ...l, title: small(l.starter), minutes: 5 };
    return { ...l, minutes: minutes(l.minutes, feel) };
  });
}

export interface PlanChange { id: string; before: Pick<Leg, "title" | "minutes">; after: Pick<Leg, "title" | "minutes"> }

/** What would be different this week. */
export const changes = (goals: Goal[], feel: Feel, swap: string | null, today: DateKey): PlanChange[] =>
  goals.flatMap((g) => {
    const next = new Map(tune(g, feel, swap, today).map((l) => [l.id, l]));
    return current(g, today).map((l) => ({ id: l.id, before: l, after: next.get(l.id)! })).filter((c) => c.before.title !== c.after.title || c.before.minutes !== c.after.minutes);
  });

/** The time they gave it has run out. */
export const timeUp = (goal: Goal, today: DateKey) => !!goal.months && today > addDays(goal.startsOn, stopDay(3, goal.months) - 1);

/** One more month, counted from today for anyone who's been away a while. */
export function extended(goal: Goal, today: DateKey): Goal {
  const next = { ...goal, months: (goal.months ?? 12) + 1 };
  return timeUp(next, today) ? extended(next, today) : next;
}

/** What it took, for the finish. */
export function effort(goalId: string, days: Days) {
  const done = Object.values(days).map((d) => d.legs.filter((l) => l.goalId === goalId && l.doneAt)).filter((l) => l.length);
  return { steps: done.reduce((n, l) => n + l.length, 0), days: done.length, minutes: done.flat().reduce((n, l) => n + l.minutes, 0) };
}
