import { expect, test } from "vitest";
import { emailLooksRight, firstName } from "./account";
import { trialLeft } from "./plus";

test("the trial is 14 days, counting the first", () => {
  expect(trialLeft("2026-12-01", "2026-12-01")).toBe(14);
  expect(trialLeft("2026-12-01", "2026-12-14")).toBe(1);
  expect(trialLeft("2026-12-01", "2026-12-15")).toBe(0);
  expect(trialLeft("2026-12-01", "2027-03-01")).toBe(0);
  // Starting tomorrow doesn't make it longer.
  expect(trialLeft("2026-12-02", "2026-12-01")).toBe(14);
});

test("sign-up catches a mistyped email", () => {
  expect(["sam@example.com", " a.b+c@mail.example.co.uk "].every(emailLooksRight)).toBe(true);
  expect(["", "sam", "sam@", "sam@example", "sam @example.com", "sam@example."].some(emailLooksRight)).toBe(false);
});

test("the list only shows a first name", () => {
  expect(firstName(" Alex Smith ")).toBe("Alex");
  expect(firstName("")).toBe("");
});
