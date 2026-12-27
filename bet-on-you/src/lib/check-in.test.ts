import { describe, expect, test } from "vitest";
import { plannedAlerts } from "./alerts";
import { changes, checkInDue, effort, reviewWeek, timeUp, tune } from "./check-in";
import { addDays, fromKey } from "./dates";
import { emptyGame, useGame } from "./store";
import type { DayLog, Goal, Leg } from "./types";

const start = "2026-03-01";
const today = addDays(start, 8);
const leg = (id: string, minutes: number, phase?: number): Leg => ({ id, goalId: "g", title: `Do ${id}`, minutes, effort: 2, days: [0, 1, 2, 3, 4, 5, 6], tip: "", starter: `Start ${id}.`, phase });
const goal: Goal = { id: "g", title: "Run", raw: "run", statement: "I run", category: "x", startsOn: start, legs: [leg("a", 30), leg("b", 5), leg("c", 20, 0), leg("d", 40, 1)], milestones: [], months: 3, archived: false };
const rules = { dailyPct: 100, cashoutPct: 50, weeklyDays: 5, weeklyPartialDays: 3 };
const log = (date: string, done: string[]): DayLog => ({ date, placedAt: null, legs: ["a", "b"].map((id) => ({ ...leg(id, 10), legId: id, doneAt: done.includes(id) ? 1 : null })) });
const days = Object.fromEntries(Array.from({ length: 9 }, (_, i) => addDays(start, i)).map((d, i) => [d, log(d, i % 2 ? ["b"] : i === 8 ? ["a", "b"] : [])]));

describe("weekly check-in", () => {
  test("comes a week after the start, then a week after the last", () => {
    expect([6, 7].map((n) => checkInDue(start, null, addDays(start, n)))).toEqual([false, true]);
    expect([6, 7].map((n) => checkInDue(start, today, addDays(today, n)))).toEqual([false, true]);
    expect(checkInDue(null, null, today)).toBe(false);
  });

  test("looks at the last seven days, not today, and finds the step that never gets done", () => {
    expect(reviewWeek(days, [goal], rules, today)).toEqual({ landed: 0, days: 7, done: 4, total: 14, stuck: { legId: "a", title: "Do a", starter: "Start a" } });
    expect(reviewWeek({}, [goal], rules, today)).toMatchObject({ days: 0, stuck: null });
  });

  test("eases off, steps up or leaves the plan alone", () => {
    const mins = (feel: "hard" | "right" | "easy") => tune(goal, feel, null, today).map((l) => l.minutes);
    expect(mins("hard")).toEqual([20, 5, 15, 30]);
    expect(mins("easy")).toEqual([40, 10, 25, 50]);
    expect(mins("right")).toEqual([30, 5, 20, 40]);
    // Walked stretches stay, and only what's on now is shown.
    expect(tune(goal, "hard", null, addDays(start, 30))[2].minutes).toBe(20);
    expect(changes([goal], "hard", null, today).map((c) => c.id)).toEqual(["a", "c"]);
    expect(changes([goal], "right", "a", today)).toMatchObject([{ after: { title: "Start a", minutes: 5 } }]);
  });

  test("is saved, and changes today without touching what's done", () => {
    useGame.setState({ ...emptyGame(), today, startDate: start, goals: [goal], days: { ...days, [today]: { ...days[today], legs: days[today].legs.map((l) => ({ ...l, doneAt: l.legId === "a" ? 1 : null })) } } });
    useGame.getState().checkIn("hard", null, "tired");
    const s = useGame.getState();
    expect([s.checkedInOn, s.settings.excuse]).toEqual([today, "tired"]);
    expect(s.days[today].legs.map((l) => [l.legId, l.minutes, !!l.doneAt])).toEqual([["a", 20, true], ["b", 5, false], ["c", 15, false]]);
    expect(s.days[addDays(today, -1)].legs[0].minutes).toBe(10);
  });
});

test("a small day swaps what's left for two-minute versions", () => {
  useGame.setState({ ...emptyGame(), today, startDate: start, goals: [goal], days: { [today]: { ...log(today, ["a"]) } } });
  useGame.getState().smallDay();
  expect(useGame.getState().days[today].legs.map((l) => [l.title, l.minutes])).toEqual([["Do a", 10], ["Start b", 2]]);
});

describe("finishing", () => {
  test("a goal that's done leaves the slip, is kept as a win and goes in the evidence", () => {
    useGame.setState({ ...emptyGame(), today, startDate: start, goals: [goal], days });
    useGame.getState().finishGoal("g");
    const s = useGame.getState();
    expect(s.goals[0]).toMatchObject({ archived: true, doneOn: today });
    expect(s.finished).toBe("g");
    expect(s.signs[0].text).toBe("I did it: Run");
    expect(s.days[today].legs.map((l) => l.legId)).toEqual(["a", "b"]);
    expect(effort("g", days)).toEqual({ steps: 6, days: 5, minutes: 60 });
  });

  test("time runs out after the last day, and more can be given", () => {
    expect([90, 91].map((n) => timeUp(goal, addDays(start, n)))).toEqual([false, true]);
    useGame.setState({ ...emptyGame(), today, startDate: start, goals: [goal] });
    useGame.getState().moreTime("g");
    expect(useGame.getState().goals[0].months).toBe(4);
    // Back after months away, one tap is still enough.
    const late = addDays(start, 300);
    useGame.setState({ today: late });
    useGame.getState().moreTime("g");
    expect(timeUp(useGame.getState().goals[0], late)).toBe(false);
  });
});

test("the evening nudge comes for three days, only while something's left", () => {
  const settings = { ...emptyGame().settings, morningBell: true };
  const at = fromKey(today).setHours(7);
  const evenings = (d: DayLog) => plannedAlerts({ goals: [goal], days: { [today]: d }, settings, rituals: [], isDemo: false }, today, at).filter((a) => a.id >= 300);
  expect(evenings(log(today, []))).toHaveLength(3);
  expect(new Date(evenings(log(today, []))[0].at).getHours()).toBe(19);
  expect(evenings(log(today, ["a", "b"]))).toHaveLength(2);
});
