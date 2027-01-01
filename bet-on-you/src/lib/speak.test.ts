import { readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { COACH_LINES } from "./ai/coach";
import { OPENERS } from "./hesitation";
import { KICKS } from "./kicks";
import { clipFor } from "./speak";

it("has a recording for every line the coach can say, and no spares", () => {
  const lines = [...Object.values(COACH_LINES).flat(), ...Object.values(OPENERS), ...KICKS];
  const clips = lines.map(clipFor);
  expect(new Set(clips).size).toBe(lines.length);
  expect(readdirSync("public/voice").sort()).toEqual(clips.sort());
});
