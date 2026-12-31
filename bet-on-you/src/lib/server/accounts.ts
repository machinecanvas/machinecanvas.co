import { randomBytes, randomInt } from "node:crypto";
import type { TransactionSql } from "postgres";
import { z } from "zod";
import { emailLooksRight, firstName } from "../account";
import { db, Refusal, scramble, within } from "./db";
import { sendMail } from "./mail";
import { checkWords } from "./moderate";

const CODE_MINUTES = 10;
const TRIES = 5;
const SESSION_DAYS = 180;
/** Resend's free plan stops at 100 a day, so stop first and say so. */
const EMAILS_A_DAY = 90;

const Email = z.string().trim().toLowerCase().max(254).refine(emailLooksRight);
const Ask = z.object({ email: Email, name: z.string().trim().min(1).max(24).transform(firstName), adult: z.literal(true) });
const Rename = z.object({ name: z.string().trim().min(1).max(24).transform(firstName) });
const Check = z.object({ email: Email, code: z.string().trim().regex(/^\d{6}$/) });

/** Says the same thing whether or not the email has an account, so it can't be used to find out. */
export async function sendCode(body: unknown, ip: string) {
  const ask = Ask.safeParse(body);
  if (!ask.success) throw new Refusal("We need your first name, your email, and to know you're 18 or over.");
  const { email, name } = ask.data;
  checkWords([name]);
  if (!(await within("code-ip", ip, 20, 60)) || !(await within("code-email", email, 5, 60))) throw new Refusal("That's a lot of codes. Try again in an hour.", 429);
  if (!(await within("code-all", "", EMAILS_A_DAY, 24 * 60))) throw new Refusal("We've sent all the codes we can today. Try again tomorrow.", 503);

  const sql = db();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  await sql`
    insert into codes (email, hash, name, expires_at) values (${email}, ${scramble(email, code)}, ${name}, now() + ${CODE_MINUTES} * interval '1 minute')
    on conflict (email) do update set hash = excluded.hash, name = excluded.name, tries = 0, expires_at = excluded.expires_at`;
  await sql`delete from codes where expires_at < now()`;
  await sql`delete from limits where resets_at < now()`;
  await sql`delete from sessions where expires_at < now()`;
  try {
    await sendMail(email, `${code} is your Bet On You code`, `Your code is ${code}\n\nType it into the app in the next ${CODE_MINUTES} minutes. If you didn't ask for it, ignore this email and nothing will happen.\n\nBet On You`);
  } catch (e) {
    console.error("Code not sent:", e instanceof Error ? e.message : e);
    throw new Refusal("We couldn't send your code. Check the email address and try again.", 503);
  }
  return {};
}

export async function checkCode(body: unknown, ip: string) {
  const { email, name, result: token } = await withCode(body, ip, async (tx, email, name) => {
    const token = randomBytes(32).toString("base64url");
    const [u] = await tx<{ id: string; name: string }[]>`
      insert into users (email, name) values (${email}, ${name}) on conflict (email) do update set email = excluded.email returning id, name`;
    await tx`insert into sessions (token_hash, user_id, expires_at) values (${scramble(token)}, ${u.id}, now() + ${SESSION_DAYS} * interval '1 day')`;
    return { name: u.name, result: token };
  });
  return { token, name, email };
}

/** Uses up a code, and does what it was for in the same step. */
async function withCode<T extends object>(body: unknown, ip: string, then: (tx: TransactionSql, email: string, name: string) => Promise<T>): Promise<T & { email: string }> {
  const check = Check.safeParse(body);
  if (!check.success) throw new Refusal("The code is the 6 numbers in the email.");
  const { email, code } = check.data;
  if (!(await within("check-ip", ip, 60, 60))) throw new Refusal("That's a lot of tries. Try again in an hour.", 429);

  const sql = db();
  // The try is counted before the code is looked at, so guessing in parallel gains nothing.
  const [waiting] = await sql`update codes set tries = tries + 1 where email = ${email} and expires_at > now() and tries < ${TRIES} returning tries`;
  if (!waiting) throw new Refusal("That code has run out. Ask for a new one.", 410);
  const done = await sql.begin(async (tx) => {
    // Deleting it is what uses it up, so a code only ever works once.
    const [used] = await tx<{ name: string }[]>`delete from codes where email = ${email} and hash = ${scramble(email, code)} returning name`;
    return used ? then(tx, email, used.name) : null;
  });
  if (!done) throw new Refusal(waiting.tries >= TRIES ? "That code has run out. Ask for a new one." : "That's not the code. Check the email and try again.", 401);
  return { ...(done as T), email };
}

const tokenIn = (request: Request) => request.headers.get("authorization")?.match(/^Bearer (\S{20,100})$/)?.[1];

/** Who's asking, or null for someone who's just looking. A token that's run out is refused, so the app knows to ask again. */
export async function whoIs(request: Request): Promise<string | null> {
  const token = tokenIn(request);
  if (!token) return null;
  const [s] = await db()<{ user_id: string }[]>`select user_id from sessions where token_hash = ${scramble(token)} and expires_at > now()`;
  if (!s) throw new Refusal("You've been signed out. Sign up again with the same email to carry on.", 401);
  return s.user_id;
}

export async function mustBe(request: Request): Promise<string> {
  const id = await whoIs(request);
  if (!id) throw new Refusal("Sign up first.", 401);
  return id;
}

export async function signOut(request: Request) {
  const token = tokenIn(request);
  if (token) await db()`delete from sessions where token_hash = ${scramble(token)}`;
  return {};
}

export async function renameAccount(request: Request, body: unknown) {
  const id = await mustBe(request);
  const change = Rename.safeParse(body);
  if (!change.success) throw new Refusal("We need your first name.");
  const { name } = change.data;
  checkWords([name]);
  await db()`update users set name = ${name} where id = ${id}`;
  return { name };
}

/** The code went to the new email, so typing it in proves it's theirs. */
export async function moveAccount(request: Request, body: unknown, ip: string) {
  const id = await mustBe(request);
  const { email, was } = await withCode(body, ip, async (tx, email) => {
    const [taken] = await tx`select 1 from users where email = ${email} and id <> ${id}`;
    if (taken) throw new Refusal("That email already has an account. Sign out, then sign in with it.", 409);
    const [{ email: was }] = await tx<{ email: string }[]>`select email from users where id = ${id} for update`;
    await tx`update users set email = ${email} where id = ${id}`;
    return { was };
  });
  // So nobody can quietly walk off with someone's account.
  if (was !== email) await sendMail(was, "Your Bet On You email was changed", "Your account now uses a different email. If that wasn't you, reply to this email.\n\nBet On You").catch((e) => console.error("Change email not sent:", e instanceof Error ? e.message : e));
  return { email };
}

export async function deleteAccount(request: Request) {
  const id = await mustBe(request);
  const sql = db();
  await sql`delete from codes where email = (select email from users where id = ${id})`;
  await sql`delete from users where id = ${id}`;
  return {};
}
