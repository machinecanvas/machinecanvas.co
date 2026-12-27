import { expect, test } from "vitest";
import { backedGoal, daysTo, dueDate, endingFor, inOrder, LATE_DAYS, pounds, profileReady, SAMPLE_PEOPLE, split, withPledge } from "./people";

const ids = (order: Parameters<typeof inOrder>[1]) => inOrder(SAMPLE_PEOPLE, order).map((p) => p.name);

test("the list sorts by who's closest, most backed and longest odds", () => {
  expect(ids("near")[0]).toBe("Tom");
  expect(ids("backed")[0]).toBe("Dean");
  expect(ids("outsiders")[0]).toBe("Grace");
  expect(SAMPLE_PEOPLE[0].name).toBe("Priya");
});

test("a pledge adds its money and one backer, and none adds nothing", () => {
  const dean = SAMPLE_PEOPLE[3];
  expect(withPledge(dean, 20)).toMatchObject({ pot: 910, backers: 73 });
  expect(withPledge(dean)).toBe(dean);
});

test("a profile needs every question answered", () => {
  const full = { scares: "All of it", why: "For my mum", proof: "A photo", help: "New shoes" };
  expect(profileReady(full)).toBe(true);
  expect(profileReady({ ...full, proof: "  " })).toBe(false);
});

test("on time pays all, late pays half, and after that it all goes to the good cause", () => {
  expect([10, 0, -1, -LATE_DAYS, -LATE_DAYS - 1].map(endingFor)).toEqual(["full", "full", "half", "half", "gone"]);
  expect(split(85, "full")).toEqual({ theirs: 85, cause: 0 });
  expect(split(85, "half")).toEqual({ theirs: 42.5, cause: 42.5 });
  expect(split(85, "gone")).toEqual({ theirs: 0, cause: 85 });
  expect(pounds(42.5)).toBe("£42.50");
});

test("money never waits past a year, and a pause adds thirty days", () => {
  const goal = { startsOn: "2026-01-01", title: "Buy a home", road: ["Budget", "Save half", "Viewings"] };
  expect(dueDate({ ...goal, months: 24 })).toBe(dueDate({ ...goal, months: 12 }));
  expect(daysTo(dueDate({ ...goal, months: 3 }, true), dueDate({ ...goal, months: 3 }))).toBe(30);
  expect(backedGoal({ ...goal, months: 24 })).toBe("Save half");
  expect(backedGoal({ ...goal, months: 12 })).toBe("Buy a home");
});
