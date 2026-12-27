import { z } from "zod";
import { TOP_RUNG } from "../odds";
import { LATE_DAYS, LEAST, MOST, pounds, REPORT_REASONS, stageDue, type ListedPerson, type PeopleAnswer } from "../people";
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
  stage: z.object({ n: z.number().int().min(1).max(1000), target: line(120), startsOn: day }),
  paused: z.boolean(),
  claim: z.object({ proof: line(300), on: day }).nullable(),
});
const Id = z.object({ id: z.uuid() });

interface Row extends Omit<ListedPerson, "claim"> { claim_proof: string | null; claim_on: string | null }

/** The stage someone's on now, for joining to `users u`. */
const latest = (sql: ReturnType<typeof db>) => sql`select * from stages where user_id = u.id order by id desc limit 1`;

/** Everyone on the list, plus what's behind the person asking. Works for someone with no account too. */
export async function readList(me: string | null): Promise<PeopleAnswer> {
  const sql = db();
  const rows = await sql<Row[]>`
    select u.id, u.name, g.goal, s.n as stage, s.target, g.scares, g.why, g.proof, g.help, g.hat, g.rung, g.steps_done as done, g.steps_left as left,
      s.due_on as due, s.claim_proof, s.claim_on,
      coalesce((select json_agg(json_build_object('n', o.n, 'target', o.target) order by o.id) from stages o where o.user_id = u.id and o.id < s.id and o.id >= coalesce((select max(id) from stages where user_id = u.id and n = 1), 0) and o.claim_on is not null), '[]') as past,
      coalesce(p.pence, 0)::float8 as pence, coalesce(p.backers, 0)::int as backers, coalesce(p.mine, 0)::float8 as mine
    from goals g join users u on u.id = g.user_id join lateral (${latest(sql)}) s on true
    left join lateral (
      select sum(pence) as pence, count(distinct backer_id) as backers, sum(pence) filter (where backer_id = ${me}::uuid) as mine
      from practice_pledges where stage_id = s.id
    ) p on true
    where g.listed and u.hidden_at is null and u.id is distinct from ${me}::uuid
      and not exists (select 1 from blocks b where (b.blocker_id = ${me}::uuid and b.blocked_id = u.id) or (b.blocker_id = u.id and b.blocked_id = ${me}::uuid))
    order by g.updated_at desc limit ${MOST_SHOWN}`;
  const people = rows.map(({ claim_proof, claim_on, ...r }) => ({ ...r, claim: claim_proof && claim_on ? { proof: claim_proof, on: claim_on } : null }));
  if (!me) return { people, me: null };

  const [mine] = await sql<{ listed: boolean | null; hidden: boolean; stage: number | null }[]>`
    select g.listed, u.hidden_at is not null as hidden, (select n from stages where user_id = u.id order by id desc limit 1) as stage from users u left join goals g on g.user_id = u.id where u.id = ${me}`;
  const backers = await sql<{ name: string; pence: number }[]>`
    select u.name, sum(p.pence)::float8 as pence from practice_pledges p join users u on u.id = p.backer_id
    where p.stage_id = (select max(id) from stages where user_id = ${me}) group by u.id, u.name order by max(p.created_at) desc`;
  return { people, me: { listed: !!mine?.listed, hidden: !!mine?.hidden, stage: mine?.stage ?? null, backers: [...backers] } };
}

/** Puts someone on the list, or brings their entry up to date. */
export async function saveGoal(me: string, body: unknown) {
  const parsed = Snapshot.safeParse(body);
  if (!parsed.success) throw new Refusal("Something in your profile is missing or too long.");
  const s = parsed.data;
  checkWords([s.goal, s.stage.target, s.scares, s.why, s.proof, s.help]);
  // Proof is often a results page, so links are fine there.
  if (s.claim) checkWords([s.claim.proof.replace(/https?:\/\/\S+/g, "")]);
  if (Date.parse(s.stage.startsOn) > Date.now() + 60 * 86_400_000) throw new Refusal("That stage starts too far away.");
  if (!(await within("save", me, 120, 60))) throw new Refusal("Slow down a moment, then try again.", 429);

  await db().begin(async (sql) => {
    await sql`select 1 from users where id = ${me} for update`;
    const [was] = await sql<{ id: string; goal: string; n: number; target: string; starts_on: string; paused: boolean; backed: boolean; over: boolean }[]>`
      select s.id, g.goal, s.n, s.target, s.starts_on, s.paused, s.claim_on is not null or s.due_on + ${LATE_DAYS}::int < current_date as over,
        exists (select 1 from practice_pledges where stage_id = s.id) as backed
      from stages s join goals g using (user_id) where s.user_id = ${me} order by s.id desc limit 1`;
    const { n, target, startsOn } = s.stage;
    const same = !!was && was.n === n && was.target === target && was.starts_on === startsOn;
    if (was?.backed && !was.over && (!same || was.goal !== s.goal)) throw new Refusal(`People have already backed "${was.target}", so it can't change until this stage is over.`, 409);
    await sql`
      insert into goals (user_id, goal, scares, why, proof, help, hat, rung, steps_done, steps_left)
      values (${me}, ${s.goal}, ${s.scares}, ${s.why}, ${s.proof}, ${s.help}, ${s.hat}, ${s.rung}, ${s.done}, ${s.left})
      on conflict (user_id) do update set goal = excluded.goal, scares = excluded.scares, why = excluded.why, proof = excluded.proof, help = excluded.help,
        hat = excluded.hat, rung = excluded.rung, steps_done = excluded.steps_done, steps_left = excluded.steps_left, listed = true, updated_at = now()`;
    // The one pause can be used but not taken back, so it can't be used twice.
    const paused = s.paused || (same && was.paused);
    const now = { n, target, starts_on: startsOn, due_on: stageDue(startsOn, paused), paused, claim_proof: s.claim?.proof ?? null, claim_on: s.claim?.on ?? null };
    if (was && (same || !was.over)) await sql`update stages set ${sql(now)} where id = ${was.id}`;
    else await sql`insert into stages ${sql({ ...now, user_id: me })}`;
  });
  return {};
}

export async function leaveList(me: string) {
  await db()`update goals set listed = false, updated_at = now() where user_id = ${me}`;
  return {};
}

export async function pledge(me: string, body: unknown) {
  const p = Id.extend({ pence: z.number().int().min(LEAST * 100).max(MOST * 100) }).safeParse(body);
  if (!p.success) throw new Refusal(`That needs to be an amount from ${pounds(LEAST)} to ${pounds(MOST)}.`);
  if (!(await within("pledge", me, 60, 60))) throw new Refusal("Slow down a moment, then try again.", 429);
  const { id, pence } = p.data;
  const added = await db()`
    insert into practice_pledges (backer_id, stage_id, pence)
    select ${me}, s.id, ${pence} from goals g join users u on u.id = g.user_id join lateral (${latest(db())}) s on true
    where g.user_id = ${id} and g.user_id <> ${me} and g.listed and u.hidden_at is null and s.claim_on is null and s.due_on + ${LATE_DAYS}::int >= current_date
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
