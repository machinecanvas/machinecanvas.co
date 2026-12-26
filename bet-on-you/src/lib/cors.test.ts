import { afterEach, expect, it, vi } from "vitest";
import { withCors } from "./cors";

const call = (origin?: string) => withCors(async () => new Response("ok"))(new Request("https://x.test/api/plan", { method: "POST", headers: origin ? { origin } : {} }));
afterEach(() => vi.unstubAllEnvs());

it("only lets the iPhone app use the AI server", async () => {
  vi.stubEnv("BUILD_TARGET", "server");
  expect((await call()).status).toBe(403);
  expect((await call("https://elsewhere.test")).status).toBe(403);
  const app = await call("capacitor://localhost");
  expect(app.status).toBe(200);
  expect(app.headers.get("Access-Control-Allow-Origin")).toBe("capacitor://localhost");
});
it("leaves the website's own calls alone", async () => {
  expect((await call()).status).toBe(200);
});
