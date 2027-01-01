import { Flaps } from "@/components/board/price-board";
import { Drip } from "@/components/drip/drip";
import { clock, endingFor, people, pounds, split, type Person } from "@/lib/people";

/** Someone's whole profile: the goal, how far along they are, and what's waiting for them. */
export function PersonCard({ person: p, me }: { person: Person; me?: boolean }) {
  const ending = endingFor(p.daysLeft);
  const { theirs } = split(p.pot, ending);
  const walked = p.done / Math.max(1, p.done + p.left);
  return (
    <article className="panel overflow-clip">
      <div className="bg-slip p-5 text-slip-ink">
        <div className="flex items-center gap-4">
          <span className="grid size-20 shrink-0 place-items-center rounded-full bg-water"><Drip hat={p.hat} still className="w-14" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold wrap-break-word">{p.name}</p>
            <p className="text-slip-dim">{p.price.standing}</p>
          </div>
          <Flaps price={p.price} small />
        </div>
        <h1 className="mt-4 text-5xl wrap-break-word">{p.goal}</h1>
      </div>
      <div className="p-5">
        <h2 className="text-2xl text-chalk-dim">Stage {p.stage}</h2>
        <p className="mb-5 text-2xl leading-tight font-bold wrap-break-word">{p.target}</p>
        <p className="font-heading text-6xl leading-none text-hot">{pounds(theirs)}</p>
        <p className="mt-1">{p.pot && ending === "gone" ? "This pot went to a good cause. The goal's still there to finish." : p.pot ? `waiting from ${people(p.backers)}, if ${me ? "you make" : `${p.name} makes`} it` : ending === "gone" ? "Time's up on this stage." : me ? "Nobody's behind this stage yet. Be on the list so they can be." : "Be the first to back them."}</p>
        {ending !== "gone" && <p className={`mt-3 inline-block rounded-full px-3 py-1 font-bold ${ending === "half" ? "bg-pop" : "bg-steel"}`}>{clock(p.daysLeft, p.pot)}</p>}
        <div className="mt-5 h-4 overflow-hidden rounded-full bg-felt-raised" role="meter" aria-label="Steps done" aria-valuemin={0} aria-valuemax={p.done + p.left} aria-valuenow={p.done}>
          <div className="h-full rounded-full bg-steel" style={{ width: `${Math.max(4, walked * 100)}%` }} />
        </div>
        <p className="mt-2 flex justify-between gap-3 text-sm font-bold"><span>{p.done.toLocaleString("en-GB")} steps done</span><span>{p.left.toLocaleString("en-GB")} to go</span></p>
        {!!p.past?.length && (
          <div className="mt-6">
            <h2 className="text-2xl">Stages done</h2>
            <ul className="mt-1 divide-y">
              {p.past.map((s) => <li key={s.n} className="flex justify-between gap-4 py-2"><span className="wrap-break-word">{s.n}. {s.target}</span>{!!s.won && <b>{pounds(s.won)}</b>}</li>)}
            </ul>
          </div>
        )}
        <dl className="mt-6 grid gap-4 text-lg leading-snug">
          {[["What scares me", p.scares], ["Why it matters", p.why], ["How you'll know I've done it", p.proof], ["What I'd do with the money", p.help], ...(p.claim ? [[p.check === "yes" ? "I've done it, and it's been checked" : p.check ? "I've done it. My proof is being checked" : "I've done it", p.claim]] : [])].map(([q, a]) => (
            <div key={q}><dt className="text-base text-chalk-dim">{q}</dt><dd className="font-bold wrap-break-word">{a}</dd></div>
          ))}
        </dl>
      </div>
    </article>
  );
}
