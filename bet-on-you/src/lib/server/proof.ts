import { randomBytes } from "node:crypto";
import { z } from "zod";
import { endingFor, daysTo, pounds, proofCode, split } from "../people";
import { db, Refusal, scramble } from "./db";
import { sendMail } from "./mail";

/** Where the admin's link points. Never taken from the request, or a forged one could send the link somewhere else. */
const SERVER = process.env.SERVER_URL ?? "https://bet-on-you-ai.vercel.app";
/** Stripe gives money back after 90 days, so this leaves two to pay it out. */
const DECIDE_BY_DAYS = 88;

/** The admin's email, which people send photos to. They see it, so it's asked for by name rather than borrowed from REPORTS_TO. */
export function proofInbox() {
  const to = process.env.PROOF_TO;
  if (!to) throw new Refusal("We can't check proof just yet. Try again later.", 503);
  return to;
}

export interface Claimed { name: string; goal: string; target: string; promised: string; said: string; claim_on: string; due_on: string; starts_on: string; pence: number; code: string; ok: boolean | null; note: string | null }

export function newCheck() {
  const key = randomBytes(32).toString("base64url");
  return { code: proofCode(), key, claim_key: scramble(key) };
}

const facts = (c: Claimed): [string, string][] => {
  const { theirs, cause } = split(c.pence / 100, endingFor(daysTo(c.due_on, c.claim_on)));
  return [
    ["Code to look for", c.code], ["Goal", c.goal], ["This stage", c.target], ["Proof they promised", c.promised], ["What they say happened", c.said],
    ["Says it was done", c.claim_on], ["Was due", c.due_on], ["If you say yes", `${pounds(theirs)} to them${cause ? `, ${pounds(cause)} to a good cause` : ""}`],
    ["Decide by, at the very latest", new Date(Date.parse(c.starts_on) + DECIDE_BY_DAYS * 86_400_000).toISOString().slice(0, 10)],
  ];
};

export const tellAdmin = (key: string, c: Claimed) =>
  sendMail(proofInbox(), `Proof ${c.code}: ${c.name} says it's done`, `${c.name} has been asked to email you photos with ${c.code} in the subject and written on paper in the picture.\n\n${facts(c).map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nWhen you've seen the photos, decide here:\n${SERVER}/api/proof?key=${key}\n\nDon't pass this link on. Whoever has it can say yes.`);

const find = (key: string) => db()<Claimed[]>`
  select u.name, g.goal, s.target, g.proof as promised, s.claim_proof as said, s.claim_on, s.due_on, s.starts_on, s.claim_code as code, s.claim_ok as ok, s.claim_note as note,
    (select coalesce(sum(pence), 0)::float8 from practice_pledges where stage_id = s.id) as pence
  from stages s join users u on u.id = s.user_id join goals g on g.user_id = u.id where s.claim_key = ${scramble(key)}`;

const Decision = z.object({ key: z.string().min(20).max(100), ok: z.enum(["yes", "no"]), note: z.string().trim().max(300) });

/** Yes is final. After a no they can send more, so a no can still become a yes. */
async function decide(form: FormData) {
  const d = Decision.safeParse({ key: form.get("key"), ok: form.get("ok"), note: form.get("note") ?? "" });
  if (!d.success) return;
  const { key, note } = d.data;
  const ok = d.data.ok === "yes";
  const [done] = await db()<{ email: string; target: string; code: string }[]>`
    update stages s set claim_ok = ${ok}, claim_note = ${ok ? null : note || null} from users u
    where u.id = s.user_id and s.claim_key = ${scramble(key)} and s.claim_ok is distinct from true returning u.email, s.target, s.claim_code as code`;
  if (!done) return;
  const text = ok
    ? `We've checked your proof for "${done.target}", and it's a yes. You did it!\n\nOpen the app to set your next stage.`
    : `We couldn't confirm "${done.target}" from what you sent.${note ? `\n\n${note}` : ""}\n\nSend more photos to ${proofInbox()} with ${done.code} in the subject and we'll look again.`;
  // The decision is saved either way, and the app shows it.
  await sendMail(done.email, ok ? "Your proof checks out" : "We need a bit more proof", `${text}\n\nBet On You`).catch((e) => console.error("Decision email not sent:", e instanceof Error ? e.message : e));
}

const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(title: string, body: string, status = 200) {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${safe(title)}</title>
<style>body{font:18px/1.45 system-ui;max-width:34rem;margin:auto;padding:1.5rem;background:#e2f2fd;color:#0b3320}h1{line-height:1.1}dt{color:#456;margin-top:.8rem;font-size:.9rem}dd{margin:0;font-weight:700;overflow-wrap:anywhere}button,textarea{font:inherit;width:100%;box-sizing:border-box;padding:.8rem;border-radius:.8rem;border:2px solid #077a3d;margin-top:.6rem}button{font-weight:800;background:#fff;color:#077a3d}.yes{background:#077a3d;color:#fff}form{margin-top:1.6rem}</style>
<body><h1>${safe(title)}</h1>${body}</body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
}

/** The admin's page. Opening it changes nothing, because mail apps open links by themselves to check them. */
export async function proofPage(request: Request) {
  try {
    const form = request.method === "POST" ? await request.formData() : null;
    if (form) await decide(form);
    const key = String(form?.get("key") ?? new URL(request.url).searchParams.get("key") ?? "");
    const [c] = key ? await find(key) : [];
    if (!c) return page("This link has run out", "<p>They may have taken it back or sent it again. Look for a newer email.</p>", 404);
    const list = `<dl>${facts(c).map(([k, v]) => `<dt>${k}</dt><dd>${safe(v)}</dd>`).join("")}</dl>`;
    if (c.ok) return page(`You said yes to ${c.name}`, `<p>They've been told. This can't be changed.</p>${list}`);
    const hidden = `<input type="hidden" name="key" value="${safe(key)}">`;
    return page(c.ok === false ? `You asked ${c.name} for more` : `Did ${c.name} do it?`, `${list}
<form method="post" action="/api/proof">${hidden}<button class="yes" name="ok" value="yes">Yes, they did it</button></form>
<form method="post" action="/api/proof">${hidden}<label for="note">What's missing? They'll see this.</label><textarea id="note" name="note" maxlength="300" rows="3">${safe(c.note ?? "")}</textarea><button name="ok" value="no">Not enough proof</button></form>`);
  } catch (e) {
    console.error("Proof page failed:", e instanceof Error ? e.message : e);
    return page("Something went wrong", "<p>Try again in a minute.</p>", 500);
  }
}
