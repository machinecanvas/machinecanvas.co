import { z } from "zod";
import { TOP_RUNG } from "../odds";
import { LATE_DAYS, PAUSE_DAYS, REPORT_REASONS, type ListedPerson, type PeopleAnswer } from "../people";
import { HATS } from "../points";
import { db, Refusal, within } from "./db";
import { sendMail } from "./mail";
import { checkWords } from "./moderate";

const MOST_SHOWN = 200;
/** This many different people reporting someone takes them off the list until the owner has looked. */
const REPORTS_TO_HIDE = 3;

const line = (max: number) => z.string().trim().min(1).max(max);
const day = z.iso.date();
const count = z.number().int().min(0).max(100_000);
const Snapshot = z.object({
  goal: line(120), scares: line(140), why: line(140), proof: line(140), help: line(140),
  hat: z.enum(HATS.map((h) => h.id)).nullable(),
  rung: z.number().int().min(0).max(TOP_RUNG),
  done: count, left: count,
  due: day,
  paused: z.boolean(),
  claim: z.object({ proof: line(300), on: day }).nullable(),
});
const Id = z.object({ id: z.uuid() });

interface Row extends Omit<ListedPerson, "claim"> { claim_proof: string | null; claim_on: string | null }

/** Everyone on the list, plus what's behind the person asking. Works for someone with no account too. */
export async function readList(me: string | null): Promise<PeopleAnswer> {
  const sql = db();
  const rows = await sql<Row[]>`
    select u.id, u.name, g.goal, g.scares, g.why, g.proof, g.help, g.hat, g.rung, g.steps_done as done, g.steps_left as left,
      g.due_on as due, g.claim_proof, g.claim_on,
      coalesce(p.pence, 0)::float8 as pence, coalesce(p.backers, 0)::int as backers, coalesce(p.mine, 0)::float8 as mine
    from goals g join users u on u.id = g.user_id
    left join lateral (
      select sum(pence) as pence, count(distinct backer_id) as backers, sum(pence) filter (where backer_id = ${me}::uuid) as mine
      from practice_pledges where person_id = u.id
    ) p on true
    where g.listed and u.hidden_at is null and u.id is distinct from ${me}::uuid
      and not exists (select 1 from blocks b where (b.blocker_id = ${me}::uuid and b.blocked_id = u.id) or (b.blocker_id = u.id and b.blocked_id = ${me}::uuid))
    order by g.updated_at desc limit ${MOST_SHOWN}`;
  const people = rows.map(({ claim_proof, claim_on, ...r }) => ({ ...r, claim: claim_proof && claim_on ? { proof: claim_proof, on: claim_on } : null }));
  if (!me) return { people, me: null };

  const [mine] = await sql<{ listed: boolean | null; hidden: boolean; due: string | null }[]>`
    select g.listed, u.hidden_at is not null as hidden, g.due_on as due from users u left join goals g on g.user_id = u.id where u.id = ${me}`;
  const backers = await sql<{ name: string; pence: number }[]>`
    select u.name, sum(p.pence)::float8 as pence from practice_pledges p join users u on u.id = p.backer_id
    where p.person_id = ${me} group by u.id, u.name order by max(p.created_at) desc`;
  return { people, me: { listed: !!mine?.listed, hidden: !!mine?.hidden, due: mine?.due ?? null, backers: [...backers] } };
}

const daysFromNow = (d: string) => (Date.parse(d) - Date.now()) / 86_400_000;

/** Puts someone on the list, or brings their entry up to date. */
export async function saveGoal(me: string, body: unknown) {
  const parsed = Snapshot.safeParse(body);
  if (!parsed.success) throw new Refusal("Something in your profile is missing or too long.");
  const s = parsed.data;
  checkWords([s.goal, s.scares, s.why, s.proof, s.help]);
  // Proof is often a results page, so links are fine there.
  if (s.claim) checkWords([s.claim.proof.replace(/https?:\/\/\S+/g, "")]);
  if (!(await within("save", me, 120, 60))) throw new Refusal("Slow down a moment, then try again.", 429);

  await db().begin(async (sql) => {
    await sql`select 1 from users where id = ${me} for update`;
    const [was] = await sql<{ goal: string; due: string; paused: boolean; backed: boolean }[]>`
      select goal, due_on as due, paused, exists (select 1 from practice_pledges where person_id = ${me}) as backed from goals where user_id = ${me}`;
    let due = s.due;
    if (was?.backed) {
      // People backed this goal by this date. Only the one pause can move it.
      if (was.goal !== s.goal) throw new Refusal(`People have already backed "${was.goal}", so it can't be swapped for another goal.`, 409);
      due = was.due;
      if (s.paused && !was.paused) due = new Date(Date.parse(was.due) + PAUSE_DAYS * 86_400_000).toISOString().slice(0, 10);
    } else if (daysFromNow(s.due) > 366 + PAUSE_DAYS) throw new Refusal("A goal people can back has to finish within a year.");
    const paused = s.paused || !!was?.paused;
    await sql`
      insert into goals (user_id, goal, scares, why, proof, help, hat, rung, steps_done, steps_left, due_on, paused, claim_proof, claim_on)
      values (${me}, ${s.goal}, ${s.scares}, ${s.why}, ${s.proof}, ${s.help}, ${s.hat}, ${s.rung}, ${s.done}, ${s.left}, ${due}, ${paused}, ${s.claim?.proof ?? null}, ${s.claim?.on ?? null})
      on conflict (user_id) do update set goal = excluded.goal, scares = excluded.scares, why = excluded.why, proof = excluded.proof, help = excluded.help,
        hat = excluded.hat, rung = excluded.rung, steps_done = excluded.steps_done, steps_left = excluded.steps_left, due_on = excluded.due_on, paused = excluded.paused,
        claim_proof = excluded.claim_proof, claim_on = excluded.claim_on, listed = true, updated_at = now()`;
  });
  return {};
}

export async function leaveList(me: string) {
  await db()`update goals set listed = false, updated_at = now() where user_id = ${me}`;
  return {};
}

export async function pledge(me: string, body: unknown) {
  const p = Id.extend({ pence: z.number().int().min(1).max(100_000_000) }).safeParse(body);
  if (!p.success) throw new Refusal("That needs to be an amount from 1p to £1,000,000.");
  if (!(await within("pledge", me, 60, 60))) throw new Refusal("Slow down a moment, then try again.", 429);
  const { id, pence } = p.data;
  const added = await db()`
    insert into practice_pledges (backer_id, person_id, pence)
    select ${me}, g.user_id, ${pence} from goals g join users u on u.id = g.user_id
    where g.user_id = ${id} and g.user_id <> ${me} and g.listed and u.hidden_at is null and g.claim_on is null and g.due_on + ${LATE_DAYS}::int >= current_date
      and not exists (select 1 from blocks b where (b.blocker_id = ${me} and b.blocked_id = ${id}) or (b.blocker_id = ${id} and b.blocked_id = ${me}))
    returning id`;
  if (!added.length) throw new Refusal("You can't back this one any more.", 409);
  return {};
}

export async function block(me: string, body: unknown) {
  const p = Id.safeParse(body);
  if (!p.success || p.data.id === me) throw new Refusal("We couldn't find them.");
  await db()`insert into blocks (blocker_id, blocked_id) select ${me}, id from users where id = ${p.data.id} on conflict do nothing`;
  return {};
}

export async function report(me: string, body: unknown) {
  const p = Id.extend({ reason: z.enum(REPORT_REASONS.map((r) => r.value)) }).safeParse(body);
  if (!p.success || p.data.id === me) throw new Refusal("Pick what's wrong first.");
  if (!(await within("report", me, 20, 24 * 60))) throw new Refusal("That's a lot of reports for one day. Try again tomorrow.", 429);
  const { id, reason } = p.data;
  const sql = db();
  const added = await sql`
    insert into reports (reporter_id, person_id, reason, goal) select ${me}, user_id, ${reason}, goal from goals where user_id = ${id} on conflict do nothing returning goal`;
  if (added.length) {
    await sql`update users set hidden_at = now() where id = ${id} and hidden_at is null and (select count(*) from reports where person_id = ${id}) >= ${REPORTS_TO_HIDE}`;
    const to = process.env.REPORTS_TO;
    // The report is saved either way, so a mail problem isn't the reporter's.
    if (to) await sendMail(to, "Someone was reported on Bet On You", `Reason: ${reason}\nPerson: ${id}\nTheir goal: ${added[0].goal}`).catch((e) => console.error("Report email not sent:", e instanceof Error ? e.message : e));
  }
  return {};
}
