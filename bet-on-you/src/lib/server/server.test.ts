import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import type { PeopleAnswer } from "../people";

// Needs a throwaway Postgres: TEST_DATABASE_URL=postgres://… npm test. It's wiped every time.
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("accounts and the list", () => {
  let sql: postgres.Sql, inbox: Server;
  let sent: { to: string; subject: string; text: string }[] = [];
  let mailWorks = true;
  let account: (r: Request) => Promise<Response>, people: (r: Request) => Promise<Response>;

  beforeAll(async () => {
    inbox = createServer((req, res) => {
      let body = "";
      req.on("data", (d) => (body += d)).on("end", () => { if (mailWorks) sent.push(JSON.parse(body)); res.writeHead(mailWorks ? 200 : 500).end("{}"); });
    });
    await new Promise<void>((r) => inbox.listen(0, "127.0.0.1", r));
    const { port } = inbox.address() as { port: number };
    Object.assign(process.env, { DATABASE_URL: url, RESEND_API_KEY: "test", MAIL_FROM: "a@b.test", REPORTS_TO: "owner@b.test", MAIL_API: `http://127.0.0.1:${port}` });
    sql = postgres(url!, { onnotice: () => {} });
    const schema = readFileSync("db/schema.sql", "utf8");
    await sql.unsafe("drop schema public cascade; create schema public");
    await sql.unsafe(schema);
    await sql.unsafe(schema); // Safe to run again.
    account = (await import("@/app/api/account/[action]/route")).POST;
    people = (await import("@/app/api/people/[action]/route")).POST;
  });
  beforeEach(async () => { await sql`truncate users, codes, limits cascade`; sent = []; mailWorks = true; });
  afterAll(async () => { await sql?.end(); inbox?.close(); });

  async function call<T = Record<string, never>>(path: string, body: unknown = {}, token?: string, ip = "1.1.1.1") {
    const [area] = path.split("/");
    const res = await (area === "account" ? account : people)(new Request(`https://x.test/api/${path}`, { method: "POST", headers: { "x-real-ip": ip, ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) }));
    return { status: res.status, ...((await res.json()) as T & { error?: string }) };
  }
  const codeFor = (to: string) => sent.filter((m) => m.to === to).at(-1)!.text.match(/\d{6}/)![0];
  async function join(name: string) {
    const email = `${name.toLowerCase()}@example.com`;
    await call("account/code", { email, name, adult: true }, undefined, name);
    const { token } = await call<{ token: string }>("account/check", { email, code: codeFor(email) }, undefined, name);
    return token;
  }
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const goal = { goal: "Run a marathon", scares: "Being last", why: "For my boys", proof: "My finish time", help: "A holiday", hat: "cap", rung: 5, done: 10, left: 90, due: inDays(100), paused: false, claim: null };
  const list = (token?: string) => call<PeopleAnswer>("people/list", {}, token);
  const idOf = async (name: string) => (await sql`select id from users where name = ${name}`)[0].id as string;

  test("signs up with a code that works once", async () => {
    expect((await call("account/code", { email: " Jo@Example.com ", name: "Jo Smith", adult: true })).status).toBe(200);
    const code = codeFor("jo@example.com");
    expect((await sql`select * from codes`)[0].hash).not.toContain(code);
    const first = await call<{ token: string; name: string }>("account/check", { email: "jo@example.com", code });
    expect(first).toMatchObject({ status: 200, name: "Jo" });
    expect((await sql`select * from sessions`)[0].token_hash).not.toBe(first.token);
    expect((await call("account/check", { email: "jo@example.com", code })).status).toBe(410);
    // Signing in again keeps the same account and name.
    await call("account/code", { email: "jo@example.com", name: "Someone", adult: true });
    expect(await call("account/check", { email: "jo@example.com", code: codeFor("jo@example.com") })).toMatchObject({ status: 200, name: "Jo" });
    expect(await sql`select 1 from users`).toHaveLength(1);
  });

  test("turns away under 18s, bad emails and rude names", async () => {
    for (const bad of [{ adult: false }, { email: "jo@example" }, { name: " " }, { name: "fuck" }]) {
      expect((await call("account/code", { email: "jo@example.com", name: "Jo", adult: true, ...bad })).status).toBeGreaterThanOrEqual(400);
    }
    expect(sent).toHaveLength(0);
  });

  test("a code can't be guessed, even all at once", async () => {
    await call("account/code", { email: "jo@example.com", name: "Jo", adult: true });
    const right = codeFor("jo@example.com");
    const wrong = right === "111111" ? "222222" : "111111";
    const tries = await Promise.all(Array.from({ length: 12 }, () => call("account/check", { email: "jo@example.com", code: wrong })));
    expect(tries.filter((t) => t.status === 401)).toHaveLength(5);
    expect((await call("account/check", { email: "jo@example.com", code: right })).status).toBe(410);
  });

  test("an old code doesn't work, and nobody can flood an inbox", async () => {
    const ask = { email: "jo@example.com", name: "Jo", adult: true };
    await call("account/code", ask);
    await sql`update codes set expires_at = now() - interval '1 second'`;
    expect((await call("account/check", { email: "jo@example.com", code: codeFor("jo@example.com") })).status).toBe(410);
    for (let i = 0; i < 6; i++) await call("account/code", ask, undefined, `ip${i}`);
    expect(sent).toHaveLength(5);
  });

  test("says so if the email can't be sent, and gives nothing away when it breaks", async () => {
    mailWorks = false;
    expect((await call("account/code", { email: "jo@example.com", name: "Jo", adult: true })).status).toBe(503);
    expect((await call("account/nope")).status).toBe(404);
    expect((await call("account/constructor")).status).toBe(404);
  });

  test("anyone can look, but only at what's public", async () => {
    const dean = await join("Dean");
    expect((await list()).people).toHaveLength(0);
    expect((await call("people/save", goal, dean)).status).toBe(200);
    const seen = await list();
    expect(seen.me).toBeNull();
    expect(seen.people[0]).toMatchObject({ name: "Dean", goal: "Run a marathon", due: goal.due, pence: 0, backers: 0 });
    expect(JSON.stringify(seen)).not.toContain("example.com");
    expect((await list(dean)).people).toHaveLength(0);
    await call("people/leave", {}, dean);
    expect((await list()).people).toHaveLength(0);
  });

  test("everything else needs a real session", async () => {
    for (const a of ["save", "leave", "pledge", "block", "report"]) expect((await call(`people/${a}`, goal)).status).toBe(401);
    expect((await list("x".repeat(43))).status).toBe(401);
    const jo = await join("Jo");
    await call("account/signout", {}, jo);
    expect((await call("people/save", goal, jo)).status).toBe(401);
  });

  test("backing adds up to the penny, and not for yourself", async () => {
    const [dean, jo, sam] = [await join("Dean"), await join("Jo"), await join("Sam")];
    await call("people/save", goal, dean);
    const id = await idOf("Dean");
    for (const [t, pence] of [[jo, 1], [jo, 500], [sam, 100_000_000]] as const) expect((await call("people/pledge", { id, pence }, t)).status).toBe(200);
    for (const pence of [0, -5, 1.5, 100_000_001, "5"]) expect((await call("people/pledge", { id, pence }, jo)).status).toBe(400);
    expect((await call("people/pledge", { id, pence: 5 }, dean)).status).toBe(409);
    expect((await list(jo)).people[0]).toMatchObject({ pence: 100_000_501, backers: 2, mine: 501 });
    expect((await list(dean)).me?.backers).toEqual([{ name: "Sam", pence: 100_000_000 }, { name: "Jo", pence: 501 }]);
  });

  test("a backed goal can't be swapped or stretched, except by one pause", async () => {
    const [dean, jo] = [await join("Dean"), await join("Jo")];
    await call("people/save", goal, dean);
    expect((await call("people/save", { ...goal, goal: "Run a half marathon" }, dean)).status).toBe(200);
    await call("people/save", goal, dean);
    await call("people/pledge", { id: await idOf("Dean"), pence: 500 }, jo);
    expect((await call("people/save", { ...goal, goal: "Eat a cake" }, dean)).status).toBe(409);
    const due = async () => (await list()).people[0].due;
    await call("people/save", { ...goal, due: inDays(300) }, dean);
    expect(await due()).toBe(goal.due);
    for (let i = 0; i < 3; i++) await call("people/save", { ...goal, paused: true }, dean);
    await call("people/save", { ...goal, paused: false }, dean);
    await call("people/save", { ...goal, paused: true }, dean);
    expect(await due()).toBe(inDays(130));
  });

  test("no backing someone who's finished or out of time, and no goals over a year", async () => {
    const [dean, jo] = [await join("Dean"), await join("Jo")];
    expect((await call("people/save", { ...goal, due: inDays(500) }, dean)).status).toBe(400);
    await call("people/save", { ...goal, claim: { proof: "See https://results.example.com/me", on: inDays(0) } }, dean);
    const id = await idOf("Dean");
    expect((await call("people/pledge", { id, pence: 5 }, jo)).status).toBe(409);
    await call("people/save", { ...goal, due: inDays(-120) }, dean);
    expect((await call("people/pledge", { id, pence: 5 }, jo)).status).toBe(409);
    await call("people/save", { ...goal, due: inDays(-20) }, dean);
    expect((await call("people/pledge", { id, pence: 5 }, jo)).status).toBe(200);
  });

  test("keeps abuse and contact details off the list", async () => {
    const dean = await join("Dean");
    for (const why of ["Because you're all cunts", "Text me on 07700 900123", "me@example.com", "Go to mysite.com"]) expect((await call("people/save", { ...goal, why }, dean)).status).toBe(422);
    expect((await call("people/save", { ...goal, goal: "Save £10,000 by 2027", why: "Run 26.2 miles in Scunthorpe" }, dean)).status).toBe(200);
  });

  test("blocking works both ways, and three reports take someone off", async () => {
    const [dean, jo, sam, kim] = [await join("Dean"), await join("Jo"), await join("Sam"), await join("Kim")];
    await call("people/save", goal, dean);
    await call("people/save", goal, jo);
    const id = await idOf("Dean");
    await call("people/block", { id }, jo);
    expect((await list(jo)).people).toHaveLength(0);
    expect((await list(dean)).people).toHaveLength(0);
    expect((await call("people/pledge", { id, pence: 5 }, jo)).status).toBe(409);
    for (const t of [sam, sam, kim]) await call("people/report", { id, reason: "fake" }, t);
    expect((await list()).people.map((p) => p.name)).toContain("Dean");
    await call("people/report", { id, reason: "rude" }, jo);
    expect((await list()).people.map((p) => p.name)).not.toContain("Dean");
    expect((await list(dean)).me?.hidden).toBe(true);
    // Coming back doesn't get round it.
    await call("people/leave", {}, dean);
    await call("people/save", goal, dean);
    expect((await list()).people.map((p) => p.name)).not.toContain("Dean");
    expect(sent.filter((m) => m.to === "owner@b.test")).toHaveLength(3);
  });

  test("deleting an account takes everything with it", async () => {
    const [dean, jo] = [await join("Dean"), await join("Jo")];
    await call("people/save", goal, dean);
    await call("people/pledge", { id: await idOf("Dean"), pence: 5 }, jo);
    expect((await call("account/delete", {}, dean)).status).toBe(200);
    expect((await sql`select (select count(*) from goals)::int + (select count(*) from practice_pledges)::int as n`)[0].n).toBe(0);
    expect(await sql`select name from users`).toEqual([{ name: "Jo" }]);
    expect((await list(dean)).status).toBe(401);
  });
});
