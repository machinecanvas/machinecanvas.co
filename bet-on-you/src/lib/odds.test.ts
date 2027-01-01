import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import { fillDays, type Days } from "./engine";
import { NO_ANSWERS, oddsFor, OPENING_RANGE, openingChance, priceFor, USUAL_OPENING } from "./odds";
import type { Goal, Rules } from "./types";

const START = "2026-03-02";
const rules: Rules = { dailyPct: 100, cashoutPct: 50, weeklyDays: 5, weeklyPartialDays: 3 };
const goal = (opening?: number, id = "g"): Goal => ({
  id, title: "G", raw: "g", statement: "I am", category: "x", startsOn: START, milestones: [], archived: false, months: 3, opening,
  legs: [0, 1].map((n) => ({ id: `${id}${n}`, goalId: id, title: "Leg", minutes: 10, effort: 1, days: [0, 1, 2, 3, 4, 5, 6], tip: "", starter: "" })),
});
/** That many days lived, with each leg ticked when `did` says so. */
const lived = (goals: Goal[], n: number, did: (day: number, goalId: string) => boolean): [Days, string] => {
  const today = addDays(START, n - 1);
  const days = fillDays({}, goals, START, today);
  Object.keys(days).sort().forEach((d, i) => { days[d] = { ...days[d], legs: days[d].legs.map((l) => ({ ...l, doneAt: did(i, l.goalId) ? 1 : null })) }; });
  return [days, today];
};
const after = (g: Goal, n: number, did: (day: number) => boolean) => { const [days, today] = lived([g], n, did); return oddsFor(g, days, rules, today); };
const ROAD = 91;

describe("opening odds", () => {
  it("move the right way for each answer, and stay in range", () => {
    const best = openingChance({ leap: "step", before: "partway", corner: "together", want: "all" }, "strong", 10);
    const worst = openingChance({ leap: "scary", before: "stopped", corner: "alone", want: "nice" }, "new", 1);
    expect(best).toBeLessThanOrEqual(OPENING_RANGE[1]);
    expect(worst).toBeGreaterThanOrEqual(OPENING_RANGE[0]);
    expect(priceFor(best).rung).toBeGreaterThan(priceFor(worst).rung + 8);
    expect(openingChance({ ...NO_ANSWERS, want: "all" }, "new", 3)).toBeGreaterThan(openingChance({ ...NO_ANSWERS, want: "nice" }, "new", 3));
  });
  it("are the price on day one, before anything is done", () => {
    const o = after(goal(0.06), 1, () => false);
    expect(o.price).toEqual(o.opening);
    expect(o.last).toEqual(o.opening);
    expect(after(goal(), 1, () => false).price).toEqual(priceFor(USUAL_OPENING));
  });
});

describe("how the odds move", () => {
  it("shorten with done days and drift with missed ones", () => {
    const good = after(goal(0.1), 7, () => true);
    const poor = after(goal(0.1), 8, () => false);
    expect(good.price.rung).toBeGreaterThan(good.opening.rung);
    expect(good.price.rung).toBeGreaterThanOrEqual(good.last.rung);
    expect(poor.price.rung).toBeLessThan(poor.opening.rung);
  });
  it("never make a favourite of anyone early on, however good the start", () => {
    for (const n of [7, 14, 21]) expect(after(goal(OPENING_RANGE[1]), n, () => true).price.favourite).toBe(false);
  });
  it("make even the longest shot the favourite with few steps left", () => {
    for (const opening of [OPENING_RANGE[0], 0.1, OPENING_RANGE[1]]) {
      const o = after(goal(opening), ROAD - 4, () => true);
      expect(o.price.favourite).toBe(true);
      expect(o.left).toBe(8);
    }
    // Four days in five is plenty for a usual start.
    expect(after(goal(0.1), ROAD - 4, (d) => d % 5 !== 0).price.favourite).toBe(true);
  });
  it("need the steps, not just the time", () => {
    expect(after(goal(0.1), ROAD - 4, () => false).price.favourite).toBe(false);
    expect(after(goal(0.1), ROAD - 4, (d) => d % 3 === 0).price.favourite).toBe(false);
  });
  it("slip when someone stops near the end", () => {
    const kept = after(goal(0.1), 75, () => true);
    const stopped = after(goal(0.1), 75, (d) => d < 65);
    expect(kept.price.favourite).toBe(true);
    expect(stopped.price.favourite).toBe(false);
  });
  it("keep each goal's odds to itself", () => {
    const both = [goal(0.1, "a"), goal(0.1, "b")];
    const [days, today] = lived(both, 10, (_, id) => id === "a");
    const [a, b] = both.map((g) => oddsFor(g, days, rules, today));
    expect(a.price.rung).toBeGreaterThan(b.price.rung);
    expect(a.total).toBe(ROAD * 2);
  });
  it("carry on past the end of the road without falling over", () => {
    const o = after(goal(0.1), ROAD + 20, () => true);
    expect(o).toMatchObject({ left: 0 });
    expect(o.price.standing).toContain("favourite");
  });
});
