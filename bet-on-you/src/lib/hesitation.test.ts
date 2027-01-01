import { describe, expect, it } from "vitest";
import { goesOut, metresMoved, readSigns } from "./hesitation";
import { kick, QUOTES } from "./kicks";
import { hoursBy, roadStops } from "./road";

const base = { waitedMs: 0, quietMs: null, movedM: null, out: false };

describe("readSigns", () => {
  it("gives them time before it says anything", () => {
    expect(readSigns({ ...base, waitedMs: 44_000, quietMs: 44_000, movedM: 500 })).toBeNull();
  });
  it("reads silence, staying put and wandering off", () => {
    expect(readSigns({ ...base, waitedMs: 50_000, quietMs: 50_000 })).toBe("quiet");
    expect(readSigns({ ...base, waitedMs: 50_000, quietMs: 5_000 })).toBeNull();
    expect(readSigns({ ...base, waitedMs: 90_000, movedM: 5, out: true })).toBe("indoors");
    expect(readSigns({ ...base, waitedMs: 50_000, movedM: 150 })).toBe("wandered");
  });
  it("knows when they've set off, and works with nothing switched on", () => {
    expect(readSigns({ ...base, waitedMs: 10_000, movedM: 80, out: true })).toBe("gone");
    expect(readSigns({ ...base, waitedMs: 120_000 })).toBe("waiting");
  });
});

it("measures distance, less the phone's own doubt", () => {
  const a = { lat: 53.8, lon: -1.55, accuracy: 10 };
  expect(metresMoved(a, { ...a, lat: 53.801 })).toBeCloseTo(101, 0);
  expect(metresMoved(a, { ...a, lat: 53.801, accuracy: 200 })).toBe(0);
});

it("guesses which steps mean leaving the house", () => {
  expect(goesOut("Run or run-walk at chatting pace")).toBe(true);
  expect(goesOut("Lay out tomorrow's kit")).toBe(false);
});

it("starts with what stops them, then takes turns with quotes", () => {
  expect(kick(0, "tough", "phone")).toContain("phone");
  expect(kick(1, "kind", null)).toContain(QUOTES[0].by);
  for (let i = 0; i < 40; i++) expect(kick(i, "cheeky", "fear")).toBeTruthy();
});

describe("the road", () => {
  it("ends on the dream, on time", () => {
    const at = (m: number) => roadStops(["a", "b", "c"], "Dream", m).map((s) => s.when);
    expect(at(12)).toEqual(["Month 3", "Month 6", "Month 9", "Year 1"]);
    expect(at(24)).toEqual(["Month 6", "Year 1", "Month 18", "Year 2"]);
    for (const m of [3, 6, 12, 24]) expect(new Set(at(m)).size).toBe(4);
  });
  it("moves along as days pass, and stops at the end", () => {
    const here = (d: number) => roadStops(["a", "b", "c"], "Dream", 12, d).findIndex((s) => s.here);
    expect([here(0), here(100), here(9999)]).toEqual([0, 1, 3]);
  });
  it("adds up the hours", () => expect(hoursBy([{ minutes: 60, days: [1, 2] }], 12)).toBe(104));
});
