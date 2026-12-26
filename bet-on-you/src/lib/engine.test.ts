import { describe, expect, it } from "vitest";
import { buildPlan, tidyTitle } from "./ai/mock-planner";
import { rewardClash } from "./ai/reward-check";
import { addDays, diffDays, weekday } from "./dates";
import { demoState } from "./demo";
import {
  accaFor, currentStreak, dayProgress, dayStatus, fillDays, formRating, OPENING_PRICE, priceFor, rebuildDay, scheduledLegs, settleVouchers, type Days,
} from "./engine";
import { advance, freezeProgress, FREEZE_MS, type Ritual } from "./ritual";
import { plannedAlerts } from "./alerts";
import { widgetDays } from "./widget";
import { levelFor, pointsFor } from "./points";
import { aiPlansLeft, emptyGame } from "./store";
import { cheer, greeting } from "./cheer";
import type { DayLog, Goal, Rewards, Rules, Voucher } from "./types";

const START = "2026-03-02"; // a Monday
const rules: Rules = { dailyPct: 100, cashoutPct: 50, weeklyDays: 5, weeklyPartialDays: 3 };
const rewards: Rewards = {
  daily: { name: "Joint", icon: "game" },
  cashout: { name: "Coffee", icon: "coffee" },
  weekly: { name: "Takeaway", icon: "pizza" },
  weeklyPartial: { name: "Film", icon: "tv" },
};

const day = (date: string, done: number, total = 4): DayLog => ({
  date,
  placedAt: null,
  legs: Array.from({ length: total }, (_, i) => ({
    legId: `l${i}`, goalId: "g", title: `Leg ${i}`, minutes: 10, effort: 1, tip: "", starter: "", doneAt: i < done ? 1 : null,
  })),
});
/** Days from START with this many of four legs done; -1 is a rest day. */
const run = (...done: number[]): Days =>
  Object.fromEntries(done.map((n, i) => {
    const d = addDays(START, i);
    return [d, n < 0 ? day(d, 0, 0) : day(d, n)];
  }));
const goalOn = (days: number[]): Goal => ({
  id: "g", title: "G", raw: "g", statement: "I am", category: "x", startsOn: START, milestones: [], archived: false,
  legs: [{ id: "l0", goalId: "g", title: "Leg", minutes: 10, effort: 1, days, tip: "", starter: "" }],
});
const EVERY = [0, 1, 2, 3, 4, 5, 6];

describe("dates", () => {
  it("counts whole days across a clock change and a year end", () => {
    expect(diffDays("2026-03-28", "2026-03-30")).toBe(2);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekday(START)).toBe(1);
  });
});

describe("a day", () => {
  it("lands at the chosen share and part-lands at the smaller one", () => {
    expect(dayProgress(day(START, 0), rules)).toMatchObject({ need: 4, cashoutNeed: 2 });
    expect(dayProgress(day(START, 0, 5), { ...rules, dailyPct: 80 }).need).toBe(4);
    expect(dayStatus(day(START, 2), rules, START, addDays(START, 1))).toBe("part");
    expect(dayStatus(day(START, 1), rules, START, addDays(START, 1))).toBe("miss");
    expect(dayStatus(day(START, 1), rules, START, START)).toBe("open");
  });
  it("has no smaller tier when there is only one leg", () => {
    expect(dayProgress(day(START, 0, 1), rules)).toMatchObject({ need: 1, cashoutNeed: null, oneAway: false });
  });
  it("flags the last leg as one away", () => {
    expect(dayProgress(day(START, 3), rules).oneAway).toBe(true);
    expect(dayProgress(day(START, 2), rules).oneAway).toBe(false);
  });
  it("keeps finished legs when the goal changes under it", () => {
    const log = { ...day(START, 1), placedAt: 5 };
    const next = rebuildDay(log, [{ ...goalOn(EVERY), legs: [] }], START);
    expect(next.legs.map((l) => l.legId)).toEqual(["l0"]);
    expect(next.placedAt).toBe(5);
  });
});

describe("streak", () => {
  it("grows on wins, holds on part and rest days, ends on a miss", () => {
    expect(currentStreak(run(4, 0, 4, 2, -1, 4), rules, addDays(START, 5))).toBe(2);
  });
  it("is not broken by an unfinished today", () => {
    expect(currentStreak(run(4, 4, 0), rules, addDays(START, 2))).toBe(2);
  });
});

describe("form and price", () => {
  const t = addDays(START, 6);
  it("opens at the prior and shortens with consistency", () => {
    expect(priceFor(formRating({}, rules, START, START))).toEqual(OPENING_PRICE);
    const good = formRating(run(4, 4, 4, 4, 4, 4, 4), rules, t, t);
    const poor = formRating(run(0, 1, 0, 0, 1, 0, 0), rules, t, t);
    expect(good).toBeGreaterThan(75);
    expect(poor).toBeLessThan(25);
    expect(priceFor(good).rung).toBeGreaterThan(priceFor(poor).rung);
  });
  it("never drops because today is unfinished, and every leg helps", () => {
    const scores = [0, 1, 2, 3, 4].map((n) => formRating(run(4, 4, 2, 4, 1, 4, n), rules, t, t));
    const before = formRating(run(4, 4, 2, 4, 1, 4), rules, addDays(START, 5), addDays(START, 5));
    expect(scores[0]).toBeGreaterThanOrEqual(before - 3);
    expect([...scores].sort((a, b) => a - b)).toEqual(scores);
    expect(scores[4]).toBeGreaterThan(scores[0]);
  });
  it("stays on the ladder at both ends", () => {
    expect(priceFor(0).implied).toBeGreaterThan(5);
    expect(priceFor(100).implied).toBeLessThan(95);
  });
});

describe("weekly accumulator", () => {
  it("shrinks its target to fit a plan with rest days", () => {
    const acca = accaFor({}, [goalOn([1, 3, 5])], { ...rules, weeklyDays: 6 }, START, START, addDays(START, -1));
    expect(acca).toMatchObject({ need: 3, partialNeed: 2, left: 3 });
  });
  it("starts a new block every seven days", () => {
    const d = addDays(START, 7);
    expect(accaFor({}, [goalOn(EVERY)], rules, START, d, d)).toMatchObject({ number: 2, start: d });
  });
});

describe("payouts", () => {
  const settleAt = (v: Voucher[], days: Days, date: string) =>
    settleVouchers(v, rewards, { date, progress: dayProgress(days[date], rules) }, accaFor(days, [goalOn(EVERY)], rules, START, date, date));
  const ids = (v: Voucher[]) => v.map((x) => x.id);

  it("upgrades an uncollected cash-out, and takes it back when unticked", () => {
    const half = settleAt([], run(2), START);
    expect(ids(half)).toEqual([`cashout:${START}`]);
    const full = settleAt(half, run(4), START);
    expect(ids(full)).toEqual([`daily:${START}`]);
    expect(ids(settleAt(full, run(4), START))).toEqual(ids(full));
    expect(settleAt(full, run(1), START)).toEqual([]);
  });
  it("never takes back or repeats a collected reward", () => {
    const claimed = settleAt([], run(4), START).map((v) => ({ ...v, claimedAt: 1 }));
    expect(ids(settleAt(claimed, run(2), START))).toEqual([`daily:${START}`]);
    expect(ids(settleAt(claimed, run(4), START))).toEqual([`daily:${START}`]);
  });
  it("pays the week in two steps", () => {
    let v: Voucher[] = [];
    const days = run(4, 4, 4, 4, 4);
    const weekly = Object.keys(days).map((d) => {
      v = settleAt(v, Object.fromEntries(Object.entries(days).filter(([k]) => k <= d)), d);
      return v.filter((x) => x.tier.startsWith("weekly")).map((x) => x.tier).join();
    });
    expect(weekly).toEqual(["", "", "weeklyPartial", "weeklyPartial", "weekly"]);
  });
  it("skips a tier with no reward set", () => {
    const blank = { ...rewards, cashout: { name: " ", icon: "gift" as const } };
    expect(settleVouchers([], blank, { date: START, progress: dayProgress(day(START, 2), rules) }, accaFor(run(2), [goalOn(EVERY)], rules, START, START, START))).toEqual([]);
  });
});

describe("fillDays", () => {
  it("backfills an absence without touching saved days", () => {
    const saved = run(4);
    const out = fillDays(saved, [goalOn(EVERY)], START, addDays(START, 3));
    expect(Object.keys(out)).toHaveLength(4);
    expect(out[START]).toBe(saved[START]);
  });
});

describe("mock planner", () => {
  it.each([
    ["I want to run a 5k", "Running"], ["Run my own business", "Business"], ["Learn to code in Python", "Coding"],
    ["Stop smoking weed every night", "Cutting down"], ["Finish my novel", "Writing"], ["Learn Spanish", "Language"],
    ["lose 5kg", "Fitness"], ["Lose weight", "Fitness"], ["Save for a house deposit", "Money"], ["Call my mum more", "Personal goal"],
  ])("reads %s as %s", (goal, category) => {
    expect(buildPlan({ goal, minutesPerDay: 30, daysPerWeek: 5 }).category).toBe(category);
  });
  it("keeps every day close to the time budget, with work on every session day", () => {
    for (const goal of ["run a 5k", "gym", "learn spanish", "quit vaping", "xyz"]) {
      for (const minutesPerDay of [15, 30, 45, 60, 90]) {
        for (const daysPerWeek of [3, 4, 5, 6, 7]) {
          const plan = buildPlan({ goal, minutesPerDay, daysPerWeek });
          for (const p of [0, 1, 2, 3]) {
          const legs = plan.legs.filter((l) => l.phase === p);
          const active = new Set(legs.flatMap((l) => l.days));
          expect(active.size).toBe(daysPerWeek);
          for (const d of active) {
            const total = legs.filter((l) => l.days.includes(d)).reduce((n, l) => n + l.minutes, 0);
            expect(total).toBeLessThanOrEqual(minutesPerDay + 10);
          }
          }
        }
      }
    }
  });
  it("builds up gently for a beginner and changes the main step each stretch", () => {
    const { legs, needs } = buildPlan({ goal: "run a marathon", minutesPerDay: 60, daysPerWeek: 5, level: "new" });
    const sum = (p: number) => legs.filter((l) => l.phase === p).reduce((n, l) => n + l.minutes, 0);
    expect(sum(0)).toBeLessThan(sum(3));
    expect(new Set([0, 1, 2, 3].map((p) => legs.find((l) => l.phase === p)!.title)).size).toBe(4);
    expect(needs.length).toBeGreaterThan(1);
  });
  it("puts each stretch's steps on the right days, and keeps older goals running", () => {
    const at = (id: string, phase?: number) => ({ id, goalId: "g", title: id, minutes: 5, effort: 1 as const, days: [0, 1, 2, 3, 4, 5, 6], tip: "", starter: "", phase });
    const goal = { id: "g", title: "G", raw: "g", statement: "I am", category: "x", startsOn: START, months: 12, milestones: [], archived: false, legs: [at("a", 0), at("b", 1), at("d", 3), at("always")] };
    const on = (n: number) => scheduledLegs([goal], addDays(START, n)).map((l) => l.legId);
    expect(on(0)).toEqual(["a", "always"]);
    expect(on(92)).toEqual(["b", "always"]);
    expect(on(5000)).toEqual(["d", "always"]);
  });
  it("limits AI plans to five in thirty days", () => {
    const today = "2026-03-31";
    expect(aiPlansLeft({ aiPlans: [today, today, "2026-03-20", "2026-01-01"] }, today)).toBe(2);
    expect(aiPlansLeft({ aiPlans: Array(9).fill(today) }, today)).toBe(0);
  });
  it("tidies the goal into a title", () => {
    expect(tidyTitle("  I want to   run a 5k. ")).toBe("Run a 5k");
    expect(tidyTitle("I'd like to learn piano")).toBe("Learn piano");
  });
});

describe("reward check", () => {
  it("only speaks up when the reward is what they're cutting down", () => {
    expect(rewardClash("Quit weed", "A joint")).toContain("smoking");
    expect(rewardClash("Run a 5k", "A joint")).toBeNull();
    expect(rewardClash("Drink less", "Takeaway")).toBeNull();
  });
});

describe("demo", () => {
  it("shows a believable run in progress on any start day", () => {
    for (let i = 0; i < 7; i++) {
      const today = addDays(START, i);
      const s = demoState(today);
      expect(currentStreak(s.days!, s.rules!, today)).toBeGreaterThanOrEqual(2);
      expect(s.vouchers!.some((v) => !v.claimedAt)).toBe(true);
    }
  });
});

describe("water ritual", () => {
  it("goes speak, steam, tray, freezing, cube, done, and stays done", () => {
    let r: Ritual = { id: "r", intention: "I'm a runner", why: "To feel strong", stage: "speak", startedAt: 1, frozenAt: null, doneAt: null };
    const seen = [1, 2, 3, 4, 5, 6].map((t) => (r = advance(r, t)).stage);
    expect(seen).toEqual(["steam", "tray", "freezing", "cube", "done", "done"]);
    expect(r).toMatchObject({ frozenAt: 3, doneAt: 5, why: "To feel strong" });
    expect(freezeProgress(r, 3 + FREEZE_MS / 2)).toBe(0.5);
    expect(freezeProgress(r, 3 + FREEZE_MS * 9)).toBe(1);
  });
});

describe("cheer", () => {
  it("speaks from what they've done, and works without a name", () => {
    expect(greeting(8, "Sam")).toBe("Morning, Sam");
    expect(greeting(20, "")).toBe("Evening");
    expect(cheer({ streak: 9, landed: 9, legs: 30 })).toContain("9 days");
    expect(cheer({ streak: 0, landed: 1, legs: 4 })).toContain("1 day ");
    expect(cheer({ streak: 0, landed: 0, legs: 0 })).toContain("first win");
  });
});

describe("phone alerts", () => {
  const today = "2026-03-02"; // a Monday
  const at = (h: number, d = 2) => new Date(2026, 2, d, h).getTime();
  const leg = { id: "l", goalId: "g", title: "Secret task", minutes: 5, effort: 1 as const, days: [1, 3], tip: "", starter: "" };
  const game = {
    ...emptyGame(),
    goals: [{ id: "g", title: "Secret goal", raw: "x", statement: "I am", category: "c", startsOn: today, legs: [leg], milestones: [], archived: false }],
    settings: { ...emptyGame().settings, name: "Sam", morningBell: true, morningTime: "08:00" },
  };
  it("rings only on days with legs, for two weeks, and keeps goals off the lock screen", () => {
    const a = plannedAlerts(game, today, at(7));
    const first = a.filter((x) => x.id < 200);
    expect(first.map((x) => new Date(x.at).getDate())).toEqual([2, 4, 9, 11]);
    expect(new Date(first[0].at).getHours()).toBe(8);
    expect(a.find((x) => x.id === 200)!.at - first[0].at).toBe(20 * 60_000);
    expect(JSON.stringify(a)).not.toContain("Secret");
    expect(plannedAlerts(game, today, at(9)).filter((x) => x.id < 200)).toHaveLength(3);
    expect(plannedAlerts({ ...game, settings: { ...game.settings, morningBell: false } }, today, at(7))).toEqual([]);
  });
  it("doesn't nag someone who's already up", () => {
    const day = { date: today, legs: scheduledLegs(game.goals, today), placedAt: at(7) };
    expect(plannedAlerts({ ...game, days: { [today]: day } }, today, at(7)).some((x) => x.id === 200)).toBe(false);
  });
  it("pushes three times after they say they're starting, and never in the demo", () => {
    const armed = { ...game, goals: [], arming: at(10) };
    expect(plannedAlerts(armed, today, at(10)).map((x) => (x.at - at(10)) / 60_000)).toEqual([3, 8, 15]);
    expect(plannedAlerts({ ...armed, isDemo: true }, today, at(10))).toEqual([]);
  });
  it("says when the ice should be ready, and only while it's freezing", () => {
    const ritual = { id: "r", intention: "Secret", stage: "freezing" as const, startedAt: 0, frozenAt: at(10), doneAt: null };
    const quiet = { ...game, goals: [], rituals: [ritual] };
    expect(plannedAlerts(quiet, today, at(11))).toMatchObject([{ id: 1, at: at(14) }]);
    expect(plannedAlerts(quiet, today, at(15))).toEqual([]);
    expect(plannedAlerts({ ...quiet, rituals: [{ ...ritual, stage: "cube" as const }] }, today, at(11))).toEqual([]);
  });
});

describe("home screen widget", () => {
  const today = "2026-03-02"; // a Monday
  const goal = (id: string, over = {}) => ({
    id, title: id, raw: "x", statement: `I am ${id}`, category: "c", startsOn: today, milestones: [], archived: false,
    legs: [{ id: `${id}-l`, goalId: id, title: "Private step", minutes: 5, effort: 1 as const, days: [1, 3], tip: "", starter: "" }], ...over,
  });
  it("covers two weeks, with today's progress and rest days", () => {
    const goals = [goal("a")];
    const legs = scheduledLegs(goals, today).map((l) => ({ ...l, doneAt: 1 }));
    const w = widgetDays({ goals, days: { [today]: { date: today, legs, placedAt: null } }, isDemo: false }, today);
    expect(w).toHaveLength(14);
    expect(w[0]).toEqual({ date: today, line: "I am a", total: 1, done: 1 });
    expect(w[1].total).toBe(0);
    expect(w[2]).toMatchObject({ total: 1, done: 0 });
    expect(JSON.stringify(w)).not.toContain("Private");
  });
  it("takes turns between goals, and leaves out archived ones and the demo", () => {
    const goals = [goal("a"), goal("b"), goal("c", { archived: true })];
    expect([...new Set(widgetDays({ goals, days: {}, isDemo: false }, today).map((d) => d.line))].sort()).toEqual(["I am a", "I am b"]);
    expect(widgetDays({ goals, days: {}, isDemo: true }, today)).toEqual([]);
    expect(widgetDays({ goals: [], days: {}, isDemo: false }, today)).toEqual([]);
  });
});

describe("points and levels", () => {
  const today = "2026-03-02";
  const leg = (doneAt: number | null) => ({ legId: "l", goalId: "g", title: "t", minutes: 5, effort: 1 as const, tip: "", starter: "", doneAt });
  const blank = emptyGame();
  it("pays for steps and landed days, and takes it back when a step is un-ticked", () => {
    const day = (a: number | null, b: number | null) => ({ ...blank, days: { [today]: { date: today, legs: [leg(a), { ...leg(b), legId: "m" }], placedAt: null } } });
    expect(pointsFor(day(null, null), today)).toBe(0);
    expect(pointsFor(day(1, null), today)).toBe(10);
    expect(pointsFor(day(1, 1), today)).toBe(40);
  });
  it("stops paying for daydreams and signs after three a day", () => {
    const at = new Date(2026, 2, 2, 9).getTime();
    const signs = Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, text: "x", at }));
    expect(pointsFor({ ...blank, daydreams: { [today]: 50 }, signs }, today)).toBe(30);
  });
  it("moves up exactly on the line", () => {
    expect(levelFor(0)).toMatchObject({ level: 1, into: 0, size: 50 });
    expect(levelFor(49).level).toBe(1);
    expect(levelFor(50)).toMatchObject({ level: 2, into: 0, size: 100 });
    expect(levelFor(9999).title).toBe("Ocean");
  });
});
