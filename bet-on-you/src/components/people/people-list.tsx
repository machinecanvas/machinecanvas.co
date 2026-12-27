"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Choice } from "@/components/choice";
import { Confetti } from "@/components/drip/confetti";
import { Drip } from "@/components/drip/drip";
import { PageHeader } from "@/components/shell/page-header";
import { PeopleTabs } from "@/components/shell/tabs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { buzz } from "@/lib/native";
import { AMOUNTS, inOrder, ORDERS, pounds, SAMPLE_PEOPLE, withPledge, type Order, type Person } from "@/lib/people";
import { useGame } from "@/lib/store";
import { PersonCard } from "./person-card";
import { useMe } from "./use-me";

export const PreviewNote = () => <p className="mt-5 text-sm text-chalk-dim" role="note">Preview: sample people, and no real money moves.</p>;

export function PeopleList() {
  const pledges = useGame((s) => s.pledges);
  const listed = useGame((s) => s.profile?.listed);
  const me = useMe();
  const [order, setOrder] = useState<Order>("near");
  const [openId, setOpen] = useState<string | null>(null);

  const everyone = inOrder([...SAMPLE_PEOPLE.map((p) => withPledge(p, pledges[p.id])), ...(me && listed ? [me] : [])], order);
  const open = everyone.find((p) => p.id === openId);
  const show = (id: string | null) => { setOpen(id); window.scrollTo({ top: 0 }); };
  const promised = Object.values(pledges).reduce((a, b) => a + b, 0);

  if (open) return <Backing key={open.id} person={open} pledge={pledges[open.id] ?? 0} onBack={() => show(null)} />;

  return (
    <>
      <PeopleTabs />
      <PageHeader title="Goals that scare people">Back someone and give them a reason to finish. If they make it, the money&apos;s theirs. If they don&apos;t, you pay nothing.</PageHeader>
      <Choice label="Order" value={order} onChange={setOrder} options={ORDERS} />
      {promised > 0 && <p className="mt-4 font-bold">You&apos;ve promised {pounds(promised)}.</p>}
      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {everyone.map((p) => (
          <li key={p.id}>
            <Row person={p} mine={p.id === "me"} pledge={pledges[p.id]} onOpen={() => show(p.id)} />
          </li>
        ))}
      </ul>
      <PreviewNote />
      <p className="mt-1 text-sm text-chalk-dim">Odds are a game score worked out from each person&apos;s own steps. Backers never win money.</p>
    </>
  );
}

function Row({ person: p, mine, pledge, onOpen }: { person: Person; mine: boolean; pledge?: number; onOpen: () => void }) {
  const inside = (
    <>
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-water"><Drip hat={p.hat} still className="w-10" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-chalk-dim">{mine ? `${p.name} (you)` : p.name}</span>
        <span className="block text-lg leading-tight font-bold wrap-break-word">{p.goal}</span>
        <span className="mt-1 block text-sm">{p.left.toLocaleString("en-GB")} steps to go{pledge ? <b className="text-hot">, you&apos;re in for {pounds(pledge)}</b> : null}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="figures block rounded-lg bg-slip px-2 py-1 text-center text-3xl leading-none text-steel"><span className="sr-only">Odds </span>{p.price.label}</span>
        <span className="mt-1 block font-bold">{pounds(p.pot)}</span>
      </span>
    </>
  );
  const style = "panel flex h-full w-full items-center gap-3 p-4 text-left";
  return mine ? <Link href="/me" className={style}>{inside}</Link> : <button type="button" className={style} onClick={onOpen}>{inside}</button>;
}

function Backing({ person: p, pledge, onBack }: { person: Person; pledge: number; onBack: () => void }) {
  const setPledge = useGame((s) => s.pledge);
  const [amount, setAmount] = useState(5);
  const [cheer, setCheer] = useState(false);
  const [checking, setChecking] = useState(false);
  return (
    <div className="mx-auto max-w-2xl">
      <Button variant="ghost" className="-ml-3 mb-3" onClick={onBack}><ArrowLeft /> The list</Button>
      <PersonCard person={p} />
      <section className="panel-slip relative mt-5 p-5 text-slip-ink" aria-label={`Back ${p.name}`}>
        {cheer && <Confetti />}
        {pledge ? (
          <div role="status">
            <Drip mood="cheer" className="float-right w-20" />
            <h2 className="text-4xl">You&apos;re behind {p.name}</h2>
            <p className="mt-2">If {p.name} makes it, your {pounds(pledge)} goes to them. If not, you pay nothing.</p>
            <Button variant="ghost" className="mt-3 -ml-3 underline underline-offset-4 hover:bg-slip-shade hover:text-slip-ink" onClick={() => { setPledge(p.id, 0); setCheer(false); }}>Take it back</Button>
          </div>
        ) : (
          <>
            <h2 className="text-4xl">Back {p.name}</h2>
            <p className="mt-2 mb-4">You only pay if {p.name} makes it, and all you get is the glory.</p>
            <Choice label="How much" value={amount} onChange={setAmount} options={AMOUNTS.map((n) => ({ value: n, label: pounds(n) }))} className="*:data-checked:border-steel *:data-checked:bg-steel *:data-checked:text-chalk *:hover:bg-slip-shade" />
            <Button variant="paper" size="lg" className="mt-5 w-full" onClick={() => setChecking(true)}>Add {pounds(amount)}</Button>
          </>
        )}
      </section>
      <PreviewNote />
      <Dialog open={checking} onOpenChange={setChecking}>
        <DialogContent className="p-6">
          <DialogTitle className="pr-10">{pounds(amount)} for {p.name}</DialogTitle>
          <DialogDescription className="text-base text-chalk">For &quot;{p.goal}&quot;.</DialogDescription>
          <ul className="grid list-disc gap-2 pl-5 text-base">
            <li>Nothing leaves your account today.</li>
            <li>If {p.name} makes it and shows the proof, you pay {pounds(amount)}.</li>
            <li>It&apos;s a gift. You don&apos;t get anything back.</li>
          </ul>
          <Button size="lg" onClick={() => { setPledge(p.id, amount); setChecking(false); setCheer(true); buzz("win"); }}>Confirm {pounds(amount)}</Button>
          <Button variant="outline" onClick={() => setChecking(false)}>Not now</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
