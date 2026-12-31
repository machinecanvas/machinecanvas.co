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
  let proof: { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> };
  let account: (r: Request) => Promise<Response>, people: (r: Request) => Promise<Response>;

  beforeAll(async () => {
    inbox = createServer((req, res) => {
      let body = "";
      req.on("data", (d) => (body += d)).on("end", () => { if (mailWorks) sent.push(JSON.parse(body)); res.writeHead(mailWorks ? 200 : 500).end("{}"); });
    });
    await new Promise<void>((r) => inbox.listen(0, "127.0.0.1", r));
    const { port } = inbox.address() as { port: number };
    Object.assign(process.env, { DATABASE_URL: url, RESEND_API_KEY: "test", MAIL_FROM: "a@b.test", REPORTS_TO: "owner@b.test", PROOF_TO: "proof@b.test", SERVER_URL: "https://x.test", MAIL_API: `http://127.0.0.1:${port}` });
    sql = postgres(url!, { onnotice: () => {} });
    const schema = readFileSync("db/schema.sql", "utf8");
    await sql.unsafe("drop schema public cascade; create schema public");
    await sql.unsafe(schema);
    await sql.unsafe(schema); // Safe to run again.
    account = (await import("@/app/api/account/[action]/route")).POST;
    people = (await import("@/app/api/people/[action]/route")).POST;
    proof = await import("@/app/api/proof/route");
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
  const goal = { goal: "Run a marathon", scares: "Being last", why: "For my boys", proof: "My finish time", help: "A holiday", hat: "cap", rung: 5, done: 10, left: 90, stage: { n: 1, target: "Run 5k", startsOn: inDays(-10) }, paused: false, claim: null };
  const list = (token?: string) => call<PeopleAnswer>("people/list", {}, token);
  const idOf = async (name: string) => (await sql`select id from users where name = ${name}`)[0].id as string;

  const keyIn = () => sent.filter((m) => m.to === "proof@b.test").at(-1)!.text.match(/key=(\S+)/)![1];
  const look = async (key: string) => { const r = await proof.GET(new Request(`https://x.test/api/proof?key=${key}`)); return { status: r.status, html: await r.text() }; };
  const decide = async (key: string, ok: string, note = "") => (await proof.POST(new Request("https://x.test/api/proof", { method: "POST", body: new URLSearchParams({ key, ok, note }) }))).text();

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

  test("a name can be changed, but not to something rude", async () => {
    const jo = await join("Jo");
    expect(await call("account/rename", { name: " Joanna Smith " }, jo)).toMatchObject({ status: 200, name: "Joanna" });
    expect((await call("account/rename", { name: "fuck" }, jo)).status).toBe(422);
    expect((await call("account/rename", { name: "Sam" })).status).toBe(401);
    expect((await sql`select name from users`)[0].name).toBe("Joanna");
  });

  test("an email only moves once its own code is typed in, and never onto someone else's", async () => {
    const jo = await join("Jo");
    await join("Dean");
    const send = (email: string) => call("account/code", { email, name: "Jo", adult: true }, undefined, "2.2.2.2");
    await send("new@example.com");
    const code = codeFor("new@example.com");
    expect((await call("account/move", { email: "new@example.com", code })).status).toBe(401);
    expect((await call("account/move", { email: "new@example.com", code: code === "111111" ? "222222" : "111111" }, jo)).status).toBe(401);
    expect(await call("account/move", { email: "new@example.com", code }, jo)).toMatchObject({ status: 200, email: "new@example.com" });
    expect(sent.at(-1)).toMatchObject({ to: "jo@example.com", subject: "Your Bet On You email was changed" });
    expect((await sql`select name from users where email = 'new@example.com'`)[0].name).toBe("Jo");
    await send("dean@example.com");
    expect((await call("account/move", { email: "dean@example.com", code: codeFor("dean@example.com") }, jo)).status).toBe(409);
    expect(await sql`select 1 from users`).toHaveLength(2);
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
    expect(seen.people[0]).toMatchObject({ name: "Dean", goal: "Run a marathon", stage: 1, target: "Run 5k", past: [], due: inDays(50), pence: 0, backers: 0 });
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
    for (const [t, pence] of [[jo, 200], [jo, 501], [sam, 99_999_900]] as const) expect((await call("people/pledge", { id, pence }, t)).status).toBe(200);
    for (const pence of [0, -5, 199, 200.5, 99_999_901, "500"]) expect((await call("people/pledge", { id, pence }, jo)).status).toBe(400);
    expect((await call("people/pledge", { id, pence: 500 }, dean)).status).toBe(409);
    expect((await list(jo)).people[0]).toMatchObject({ pence: 100_000_601, backers: 2, mine: 701 });
    expect((await list(dean)).me?.backers).toEqual([{ name: "Sam", pence: 99_999_900 }, { name: "Jo", pence: 701 }]);
  });

  test("a backed stage can't be swapped or stretched, except by one pause", async () => {
    const [dean, jo] = [await join("Dean"), await join("Jo")];
    const save = async (change: object) => (await call("people/save", { ...goal, ...change }, dean)).status;
    const stage = (change: object) => ({ stage: { ...goal.stage, ...change } });
    await save({});
    expect(await save({ goal: "Run a half marathon", ...stage({ target: "Run 4k" }) })).toBe(200);
    await save({});
    expect(await sql`select 1 from stages`).toHaveLength(1);
    await call("people/pledge", { id: await idOf("Dean"), pence: 500 }, jo);
    for (const change of [{ goal: "Eat a cake" }, stage({ target: "Walk 1k" }), stage({ startsOn: inDays(0) }), stage({ n: 2 })]) expect(await save(change)).toBe(409);
    const due = async () => (await list()).people[0].due;
    expect(await due()).toBe(inDays(50));
    for (const paused of [true, true, false, true]) expect(await save({ paused })).toBe(200);
    expect(await due()).toBe(inDays(64));
  });

  test("finishing a stage opens the next one with an empty pot", async () => {
    const [dean, jo] = [await join("Dean"), await join("Jo")];
    await call("people/save", goal, dean);
    const id = await idOf("Dean");
    await call("people/pledge", { id, pence: 500 }, jo);
    await call("people/save", { ...goal, paused: true, claim: { proof: "See https://results.example.com/me", on: inDays(0) } }, dean);
    expect((await call("people/pledge", { id, pence: 500 }, jo)).status).toBe(409);
    await decide(keyIn(), "yes");
    expect((await call("people/save", { ...goal, stage: { n: 2, target: "Run 10k", startsOn: inDays(0) } }, dean)).status).toBe(200);
    expect((await list(jo)).people[0]).toMatchObject({ stage: 2, target: "Run 10k", past: [{ n: 1, target: "Run 5k" }], pence: 0, mine: 0, due: inDays(60), claim: null });
    expect((await list(dean)).me).toMatchObject({ stage: 2, backers: [] });
    expect((await call("people/pledge", { id, pence: 300 }, jo)).status).toBe(200);
    expect((await list()).people[0].pence).toBe(300);
    expect((await sql`select sum(pence)::int as n from practice_pledges`)[0].n).toBe(800);
  });

  describe("proof, when there's money behind it", () => {
    let dean: string, jo: string;
    const claim = { proof: "Did it <b>today</b>", on: inDays(0) };
    const save = (change: object = {}) => call("people/save", { ...goal, ...change }, dean);
    const check = async () => (await list(dean)).me!.check;
    beforeEach(async () => {
      [dean, jo] = [await join("Dean"), await join("Jo")];
      await save();
      await call("people/pledge", { id: await idOf("Dean"), pence: 500 }, jo);
      sent = [];
    });

    test("the admin gets the details and a link, and nothing is decided by opening it", async () => {
      await save({ claim });
      const c = (await check())!;
      expect(c).toMatchObject({ state: "waiting", to: "proof@b.test" });
      expect(sent).toHaveLength(1);
      expect(sent[0].subject).toContain(c.code);
      for (const fact of ["Run 5k", "My finish time", "£5 to them"]) expect(sent[0].text).toContain(fact);
      const seen = await look(keyIn());
      expect(seen.html).toContain("Yes, they did it");
      expect(seen.html).not.toContain("<b>today");
      expect((await check())!.state).toBe("waiting");
      // Others can see it's being checked, but never the code.
      const others = await list(jo);
      expect(others.people[0].claim?.check).toBe("waiting");
      expect(JSON.stringify(others)).not.toContain(c.code);
      // Ticking off a step sends no more email.
      await save({ claim, done: 11 });
      expect([sent.length, (await check())!.code]).toEqual([1, c.code]);
    });

    test("a no says what's missing, and can become a yes, which is final", async () => {
      await save({ claim });
      const key = keyIn();
      await decide(key, "no", "Can't see the code");
      expect(await check()).toMatchObject({ state: "no", note: "Can't see the code" });
      expect(sent.at(-1)).toMatchObject({ to: "dean@example.com" });
      expect((await save({ stage: { n: 2, target: "Run 10k", startsOn: inDays(0) } })).status).toBe(409);
      expect(await decide(key, "yes")).toContain("You said yes");
      await decide(key, "no");
      await save({ claim: null });
      expect(await check()).toMatchObject({ state: "yes" });
      expect(sent.filter((m) => m.to === "dean@example.com")).toHaveLength(2);
    });

    test("nothing can be swapped once backed or while it's checked", async () => {
      expect((await save({ proof: "My word" })).status).toBe(409);
      await save({ claim });
      for (const change of [{ proof: "My word" }, { goal: "Eat a cake" }, { stage: { ...goal.stage, target: "Walk 1k" } }, { stage: { n: 2, target: "Run 10k", startsOn: inDays(0) }, claim: null }]) expect((await save({ claim, ...change })).status).toBe(409);
    });

    test("finishing late can't be backdated or paused away", async () => {
      await sql`update stages set starts_on = ${inDays(-63)}, due_on = ${inDays(-3)}`;
      const stage = { ...goal.stage, startsOn: inDays(-63) };
      await save({ stage, claim: { ...claim, on: inDays(-10) } });
      expect((await sql`select claim_on::text from stages`)[0].claim_on).toBe(inDays(-1));
      expect(sent[0].text).toContain("£2.50 to them, £2.50 to a good cause");
      await save({ stage, claim, paused: true });
      expect((await list(jo)).people[0].due).toBe(inDays(-3));
    });

    test("taking it back kills the old link, and a refused stage doesn't count as done", async () => {
      await save({ claim });
      const old = keyIn();
      await save();
      expect([(await look(old)).status, await check()]).toEqual([404, null]);
      await decide(old, "yes");
      await save({ claim });
      expect((await check())!.state).toBe("waiting");
      await decide(keyIn(), "no");
      await sql`update stages set due_on = ${inDays(-20)}`;
      expect((await save({ stage: { n: 2, target: "Run 5k again", startsOn: inDays(0) } })).status).toBe(200);
      expect((await list(jo)).people[0].past).toEqual([]);
    });

    test("isn't saved if the admin can't be told, and can't flood them", async () => {
      mailWorks = false;
      expect((await save({ claim })).status).toBe(503);
      expect(await check()).toBeNull();
      mailWorks = true;
      const tries = [];
      for (let i = 0; i < 6; i++) { tries.push((await save({ claim })).status); await save(); }
      expect(tries).toContain(429);
      expect(sent.length).toBeLessThanOrEqual(5);
    });
  });

  test("with no money behind it, nobody has to check", async () => {
    const dean = await join("Dean");
    await call("people/save", { ...goal, claim: { proof: "Did it", on: inDays(0) } }, dean);
    expect(sent.filter((m) => m.to === "proof@b.test")).toHaveLength(0);
    expect((await list(dean)).me?.check).toBeNull();
    expect((await look("x".repeat(43))).status).toBe(404);
  });

  test("a new goal starts at stage one, without the last goal's stages", async () => {
    const jo = await join("Jo");
    const claim = { proof: "See my time", on: inDays(0) };
    const stages = () => list().then((l) => l.people[0].past.map((p) => p.target));
    await call("people/save", { ...goal, claim }, jo);
    await call("people/save", { ...goal, stage: { n: 2, target: "Run 10k", startsOn: inDays(0) } }, jo);
    expect(await stages()).toEqual(["Run 5k"]);
    await call("people/save", { ...goal, stage: { n: 2, target: "Run 10k", startsOn: inDays(0) }, claim }, jo);
    expect((await call("people/save", { ...goal, goal: "Write a book", stage: { n: 1, target: "Write a chapter", startsOn: inDays(0) } }, jo)).status).toBe(200);
    expect(await stages()).toEqual([]);
  });

  test("no backing once a stage has run out, though a week late is fine", async () => {
    const [dean, jo] = [await join("Dean"), await join("Jo")];
    const started = (days: number) => call("people/save", { ...goal, stage: { ...goal.stage, startsOn: inDays(-days) } }, dean);
    expect((await started(-90)).status).toBe(400);
    await started(68);
    const id = await idOf("Dean");
    expect((await call("people/pledge", { id, pence: 500 }, jo)).status).toBe(409);
    await started(67);
    expect((await list()).people).toHaveLength(1);
    await call("people/save", { ...goal, stage: { n: 2, target: "Run 6k", startsOn: inDays(-67) } }, dean);
    expect((await call("people/pledge", { id, pence: 500 }, jo)).status).toBe(200);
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
    expect((await call("people/pledge", { id, pence: 500 }, jo)).status).toBe(409);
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
    await call("people/pledge", { id: await idOf("Dean"), pence: 500 }, jo);
    expect((await call("account/delete", {}, dean)).status).toBe(200);
    expect((await sql`select (select count(*) from goals)::int + (select count(*) from stages)::int + (select count(*) from practice_pledges)::int as n`)[0].n).toBe(0);
    expect(await sql`select name from users`).toEqual([{ name: "Jo" }]);
    expect((await list(dean)).status).toBe(401);
  });
});
