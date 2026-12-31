"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Choice } from "@/components/choice";
import { Confetti } from "@/components/drip/confetti";
import { Drip } from "@/components/drip/drip";
import { PageHeader } from "@/components/shell/page-header";
import { PeopleTabs } from "@/components/shell/tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ask, sayWhy, useLive, usePeople, useSignedUp } from "@/lib/live";
import { buzz } from "@/lib/native";
import { addPounds, AMOUNTS, endingFor, fromList, inOrder, LATE_DAYS, LEAST, MOST, ORDERS, pounds, readPounds, SAMPLE_FINISHED, SAMPLE_PEOPLE, split, STAGE_DAYS, withPledge, type Order, type Person } from "@/lib/people";
import { useGame } from "@/lib/store";
import { KeepSafe } from "./keep-safe";
import { PersonCard } from "./person-card";
import { SignUp } from "./sign-up";
import { useMe } from "./use-me";

export function PreviewNote() {
  const live = useLive();
  return <p className="mt-5 text-sm text-chalk-dim" role="note">{live ? "Test version: real people, practice money. Nobody is charged or paid." : "Preview: sample people, and no real money moves."}</p>;
}

/** For people who came to look or to back someone, and haven't got a goal of their own here. */
const YourTurn = () => (
  <section className="mt-5 rounded-xl bg-pop lip-[var(--pop-lip)] p-5 text-chalk">
    <h2 className="text-3xl">What&apos;s your scary goal?</h2>
    <p className="mt-2">Put it out there and see who gets behind you. Your first 14 days are free.</p>
    <Link href="/setup" className={buttonVariants({ variant: "outline", className: "mt-4" })}>Go for mine</Link>
  </section>
);

const useChasing = () => useGame((s) => s.goals.some((g) => !g.archived));

export function PeopleList() {
  const chasing = useChasing();
  const live = useLive();
  const { people: listedPeople, error, load } = usePeople();
  const today = useGame((s) => s.today);
  const samplePledges = useGame((s) => s.pledges);
  // Opening the list is a good moment to see who's new.
  useEffect(() => { if (live) void load(); }, [live, load]);
  const pledges = live ? Object.fromEntries((listedPeople ?? []).filter((p) => p.mine).map((p) => [p.id, p.mine / 100])) : samplePledges;
  const listed = useGame((s) => s.profile?.listed);
  const signedUp = useSignedUp();
  const me = useMe();
  const [order, setOrder] = useState<Order>("near");
  const [openId, setOpen] = useState<string | null>(null);

  const everyone = inOrder([...(live ? (listedPeople ?? []).map((p) => fromList(p, today)) : SAMPLE_PEOPLE.map((p) => withPledge(p, pledges[p.id]))), ...(me && listed ? [me] : [])], order);
  const open = everyone.find((p) => p.id === openId);
  const show = (id: string | null) => { setOpen(id); window.scrollTo({ top: 0 }); };
  const promised = Object.values(pledges).reduce(addPounds, 0);

  if (open) return <Backing key={open.id} person={open} pledge={pledges[open.id] ?? 0} onBack={() => show(null)} />;

  return (
    <>
      {chasing && <PeopleTabs />}
      <PageHeader title="Goals that scare people">Back someone and give them a reason to finish. Win or lose, your money does good.</PageHeader>
      {!signedUp && <Link href="/settings" className={buttonVariants({ variant: "outline", className: "mb-4" })}>Sign up or sign in</Link>}
      <Choice label="Order" value={order} onChange={setOrder} options={ORDERS} />
      {promised > 0 && <p className="mt-4 font-bold">You&apos;ve put {pounds(promised)} behind people.</p>}
      {live && error && <p className="mt-4" role="alert">{error} <Button variant="secondary" className="ml-1" onClick={() => void load()}>Try again</Button></p>}
      {live && !error && !listedPeople && <p className="mt-4 text-chalk-dim" role="status">Finding people…</p>}
      {live && listedPeople && !everyone.length && <p className="mt-4 text-lg">Nobody&apos;s on the list yet. Someone has to go first.</p>}
      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {everyone.map((p) => (
          <li key={p.id}>
            <Row person={p} mine={p.id === "me"} pledge={pledges[p.id]} onOpen={() => show(p.id)} />
          </li>
        ))}
      </ul>
      {!chasing && <YourTurn />}
      <HowItWorks />
      {!live && <section className="mt-8">
        <h2 className="text-3xl">How it turned out</h2>
        <ul className="mt-3 divide-y">
          {SAMPLE_FINISHED.map((f) => {
            const { theirs, cause } = split(f.pot, f.ending);
            return (
              <li key={f.name} className="py-3 leading-snug">
                <b>{f.name}: {f.goal}.</b> {f.ending === "full" ? `Made it on time and got all ${pounds(theirs)}.` : f.ending === "half" ? `Made it late. ${pounds(theirs)} to ${f.name}, ${pounds(cause)} to a good cause.` : `Not this time. ${pounds(cause)} went to a good cause.`}
              </li>
            );
          })}
        </ul>
      </section>}
      <PreviewNote />
      <p className="mt-1 text-sm text-chalk-dim">Odds are a game score worked out from each person&apos;s own steps. Backers never win money.</p>
    </>
  );
}

const HowItWorks = () => (
  <section className="mt-8 panel p-5">
    <h2 className="text-3xl">Where the money goes</h2>
    <p className="mt-2">Big goals go in stages of {STAGE_DAYS} days, and each stage has its own pot. Finish one and that pot is theirs. Then the next one opens.</p>
    <dl className="mt-3 grid gap-3">
      {[["On time", "They get all of it."], ["Up to a week late", "They get half. Half goes to a good cause."], ["After that, or never", "It all goes to a good cause."]].map(([when, what]) => (
        <div key={when}><dt className="font-bold">{when}</dt><dd>{what}</dd></div>
      ))}
    </dl>
    <p className="mt-4"><b>No proof, no money.</b> They email us photos with a one-time code in, and a real person checks them before anything is paid.</p>
  </section>
);

function Row({ person: p, mine, pledge, onOpen }: { person: Person; mine: boolean; pledge?: number; onOpen: () => void }) {
  const inside = (
    <>
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-water"><Drip hat={p.hat} still className="w-10" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-chalk-dim">{mine ? `${p.name} (you)` : p.name}</span>
        <span className="block text-lg leading-tight font-bold wrap-break-word">{p.goal}</span>
        <span className="mt-1 block text-sm wrap-break-word">Stage {p.stage}: {p.target}</span>
        <span className="block text-sm text-chalk-dim">{p.claim ? (p.check === "yes" ? "Done and checked" : p.check ? "Proof being checked" : "Says it's done") : p.daysLeft < 0 ? (endingFor(p.daysLeft) === "gone" ? "Time's up" : "Running late") : p.daysLeft === 1 ? "1 day left" : p.daysLeft ? `${p.daysLeft} days left` : "Last day"}{pledge ? <b className="text-hot">, you&apos;re in for {pounds(pledge)}</b> : null}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="figures block rounded-lg bg-slip px-2 py-1 text-center text-3xl leading-none text-steel"><span className="sr-only">Odds </span>{p.price.label}</span>
        <span className="mt-1 block font-bold">{pounds(split(p.pot, endingFor(p.daysLeft)).theirs)}</span>
      </span>
    </>
  );
  const style = "panel flex h-full w-full items-center gap-3 p-4 text-left";
  return mine ? <Link href="/me" className={style}>{inside}</Link> : <button type="button" className={style} onClick={onOpen}>{inside}</button>;
}

function Backing({ person: p, pledge, onBack }: { person: Person; pledge: number; onBack: () => void }) {
  const setPledge = useGame((s) => s.pledge);
  const live = useLive();
  const signedUp = useSignedUp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chasing = useChasing();
  const [typed, setTyped] = useState("5");
  const picked = readPounds(typed);
  const amount = picked ?? 0;
  const [cheer, setCheer] = useState(false);
  const late = endingFor(p.daysLeft) === "half";
  const [checking, setCheckingOnly] = useState(false);
  const setChecking = (open: boolean) => { setCheckingOnly(open); setError(null); };
  const over = !!p.claim || endingFor(p.daysLeft) === "gone";
  const pay = async () => {
    if (live) {
      setBusy(true);
      setError(null);
      try {
        await ask("people/pledge", { id: p.id, pence: Math.round(amount * 100) });
        await usePeople.getState().load();
      } catch (e) {
        return setError(sayWhy(e));
      } finally {
        setBusy(false);
      }
    } else setPledge(p.id, amount);
    setChecking(false);
    setCheer(true);
    buzz("win");
  };
  return (
    <div className="mx-auto max-w-2xl">
      <Button variant="ghost" className="-ml-3 mb-3" onClick={onBack}><ArrowLeft /> The list</Button>
      <PersonCard person={p} />
      <section className="panel-slip relative mt-5 p-5 text-slip-ink" aria-label={`Back ${p.name}`}>
        {cheer && <Confetti />}
        {pledge > 0 && (
          <div role="status" className="mb-6">
            <Drip mood="cheer" className="float-right w-20" />
            <h2 className="text-4xl">You&apos;re behind {p.name}</h2>
            <p className="mt-2">You&apos;ve put in {pounds(pledge)}. We&apos;ll tell you how it turns out.</p>
          </div>
        )}
        {over ? <p className="clear-both text-lg">{p.claim ? `${p.check === "yes" ? `${p.name} did it, and we've checked the proof.` : p.check ? `${p.name} says this stage is done. We're checking the proof before any money moves.` : `${p.name} says this stage is done.`} You can back the next one when it opens.` : `${p.name}'s time is up on this stage. You can back the next one when it opens.`}</p> : <>
        <h2 className="clear-both text-4xl">{pledge ? "Add a bit more" : `Back ${p.name}`}</h2>
        <p className="mt-2 mb-4">{late ? `${p.name} is running late on stage ${p.stage}, so half goes to them if they finish and half to a good cause.` : `${p.name} gets it if they finish stage ${p.stage}. If not, it goes to a good cause.`}</p>
        <Choice label="How much" value={amount} onChange={(n) => setTyped(String(n))} options={AMOUNTS.map((n) => ({ value: n, label: pounds(n) }))} className="*:data-checked:border-steel *:data-checked:bg-steel *:data-checked:text-chalk *:hover:bg-slip-shade" />
        <Label htmlFor="amount" className="mt-5 mb-2 block text-base font-bold">Or type any amount</Label>
        <div className="relative">
          <span className="absolute inset-y-0 left-4 grid place-items-center font-heading text-3xl text-chalk" aria-hidden>£</span>
          <Input id="amount" inputMode="decimal" autoComplete="off" maxLength={14} value={typed} onChange={(e) => setTyped(e.target.value)} aria-invalid={picked === null} aria-describedby="amount-help" className="h-14 bg-felt pl-10 font-heading text-3xl text-chalk md:text-3xl" />
        </div>
        <p id="amount-help" className="mt-2 text-slip-dim" role="status">{typed.trim() && picked === null ? `That needs to be an amount from ${pounds(LEAST)} to ${pounds(MOST)}.` : `Anything from ${pounds(LEAST)} to ${pounds(MOST)}.`}</p>
        <Button variant="paper" size="lg" className="mt-4 w-full" disabled={picked === null} onClick={() => setChecking(true)}>{picked === null ? "Add" : `Add ${pounds(amount)}`}</Button>
        </>}
      </section>
      {pledge > 0 && !chasing && <YourTurn />}
      {live && <KeepSafe person={p} onGone={onBack} />}
      <PreviewNote />
      <Dialog open={checking} onOpenChange={setChecking}>
        <DialogContent className="p-6">
          {!signedUp ? <SignUp why={`Back ${p.name}`} onClose={() => setChecking(false)} /> : <>
          <DialogTitle className="pr-10">{pounds(amount)} for {p.name}</DialogTitle>
          <DialogDescription className="text-base text-chalk">For stage {p.stage}: {p.target}.</DialogDescription>
          <ul className="grid list-disc gap-2 pl-5 text-base">
            <li>You pay {pounds(amount)} now, and it&apos;s kept safe until this stage ends.</li>
            {late ? <li>{p.name} is late, so they get half if they finish in the next {p.daysLeft + LATE_DAYS || 1} {p.daysLeft + LATE_DAYS > 1 ? "days" : "day"}. The rest goes to a good cause.</li> : <li>On time, {p.name} gets all of it. Up to a week late, half. The rest goes to a good cause.</li>}
            <li>We check photos of the proof before {p.name} gets anything.</li>
            <li>It&apos;s a gift, so you don&apos;t get it back.</li>
          </ul>
          <p className="text-base text-muted-foreground">{live ? "Test version: this is practice money, so nothing is charged." : "A licensed payment company will take the card payment here. Nothing is charged in this preview."}</p>
          {error && <p className="text-destructive" role="alert">{error}</p>}
          <Button size="lg" disabled={busy} onClick={pay}>{busy ? "One moment…" : `Pay ${pounds(amount)}`}</Button>
          <Button variant="outline" onClick={() => setChecking(false)}>Not now</Button>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
