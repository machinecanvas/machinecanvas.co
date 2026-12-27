import { expect, test } from "vitest";
import { inOrder, profileReady, SAMPLE_PEOPLE, withPledge } from "./people";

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
