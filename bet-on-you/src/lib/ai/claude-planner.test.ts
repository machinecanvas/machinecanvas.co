import { describe, expect, it } from "vitest";
import { fitPlan, type PlanDraft } from "./claude-planner";
import { coachLine } from "./coach";

const leg = { title: "Sketch the front page", minutes: 22, effort: 2 as const, days: [1, 3, 9], tip: "Rough is fine.", starter: "Draw a box." };
const draft: PlanDraft = { declined: null, title: "Open a bakery", statement: "I run my own bakery", category: "Business", stretches: ["r1", "r2", "r3", "goal"].map((stop) => ({ stop, legs: [leg] })), needs: ["An oven", " "], milestones: ["a", "b", "c", "d", "e"], note: null };
const req = { goal: "open a bakery in Leeds", minutesPerDay: 30, daysPerWeek: 5, months: 12 };

describe("fitPlan", () => {
  it("rounds minutes, drops days they aren't free, and keeps four milestones", () => {
    const p = fitPlan(draft, req);
    expect(p.legs[0]).toMatchObject({ minutes: 20, days: [1, 3] });
    expect(p.milestones).toHaveLength(4);
    expect(p.road).toEqual(["r1", "r2", "r3"]);
    expect(p.legs.map((l) => l.phase)).toEqual([0, 1, 2, 3]);
    expect(p.needs).toEqual(["An oven"]);
    expect(p.source).toBe("claude");
  });
  it("never schedules more than the day allows", () => {
    for (const minutesPerDay of [10, 15, 30, 90]) {
      const p = fitPlan({ ...draft, stretches: draft.stretches.map((x) => ({ ...x, legs: Array(6).fill({ ...leg, minutes: 60, days: [1, 2, 3, 4, 5] }) })) }, { ...req, minutesPerDay });
      for (const q of [0, 1, 2, 3]) expect(p.legs.filter((l) => l.phase === q).reduce((n, l) => n + l.minutes, 0)).toBeLessThanOrEqual(minutesPerDay);
    }
  });
  it("uses every free day when the given ones don't fit, and rejects an empty plan", () => {
    expect(fitPlan({ ...draft, stretches: draft.stretches.map((x) => ({ ...x, legs: [{ ...leg, days: [] }] })) }, req).legs[0].days).toEqual([1, 2, 3, 4, 5]);
    expect(() => fitPlan({ ...draft, stretches: draft.stretches.slice(0, 3) }, req)).toThrow();
  });
  it("keeps the app's own safety warning ahead of the model's note", () => {
    expect(fitPlan({ ...draft, note: "Other" }, { ...req, goal: "stop drinking" }).note).toContain("doctor");
  });
});

describe("coachLine", () => {
  const day = { legId: "l", goalId: "g", doneAt: null, ...leg };
  it("fits the step they're on, and takes turns", () => {
    expect(coachLine("stuck", day)).toContain("Draw a box.");
    expect(coachLine("quiet", day, 0)).not.toBe(coachLine("quiet", day, 1));
  });
});
