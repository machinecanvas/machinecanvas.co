import { expect, test } from "vitest";
import { addPounds, daysTo, endingFor, inOrder, LATE_DAYS, nextStage, PAUSE_DAYS, pounds, proofCode, profileReady, readPounds, SAMPLE_PEOPLE, split, STAGE_DAYS, stageDue, withPledge } from "./people";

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

test("a stage, its pause and running late all fit inside Stripe's 90 days", () => {
  const start = "2026-01-01";
  expect(daysTo(stageDue(start), start)).toBe(STAGE_DAYS);
  expect(daysTo(stageDue(start, true), start)).toBe(STAGE_DAYS + PAUSE_DAYS);
  expect(STAGE_DAYS + PAUSE_DAYS + LATE_DAYS).toBeLessThanOrEqual(81);
  expect(SAMPLE_PEOPLE.every((p) => p.daysLeft <= STAGE_DAYS && p.daysLeft >= -LATE_DAYS)).toBe(true);
});

test("the next stage starts fresh and only a finished one is kept", () => {
  const p = { goalId: "g", scares: "All", why: "Mum", proof: "Photo", help: "Shoes", listed: true, paused: true, stage: { n: 1, target: "Run 5k", startsOn: "2026-01-01" } };
  const made = nextStage({ ...p, claim: { proof: "Done", on: "2026-02-01" } }, "Run 10k", "2026-02-02", 85);
  expect(made).toMatchObject({ stage: { n: 2, target: "Run 10k", startsOn: "2026-02-02" }, past: [{ n: 1, target: "Run 5k", won: 85 }], listed: true });
  expect([made.claim, made.paused]).toEqual([undefined, undefined]);
  expect(nextStage(p, "Run 5k again", "2026-04-01", 0).past).toBeUndefined();
});

test("any amount from £2 to £999,999 can be typed", () => {
  expect(["2", "5", "£1,250.50", "999,999", "10."].map(readPounds)).toEqual([2, 5, 1250.5, 999_999, 10]);
  expect(["", "0", "1.99", "2.001", "999999.01", "-5", "abc", "1e3", "1.2.3"].map(readPounds)).toEqual(Array(9).fill(null));
});

test("pennies add up, and an odd one goes to the person", () => {
  expect(addPounds(0.1, 0.2)).toBe(0.3);
  expect(split(0.01, "half")).toEqual({ theirs: 0.01, cause: 0 });
  expect(split(20.05, "half")).toEqual({ theirs: 10.03, cause: 10.02 });
  expect(pounds(1_000_000)).toBe("£1,000,000");
});

test("codes are easy to copy out by hand", () => {
  const codes = Array.from({ length: 200 }, proofCode);
  expect(codes.every((c) => /^[A-HJKMNP-Z2-9]{5}$/.test(c))).toBe(true);
  expect(new Set(codes).size).toBeGreaterThan(190);
});
