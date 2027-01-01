"use client";

import Link from "next/link";
import { useState } from "react";
import { Choice } from "@/components/choice";
import { Drip } from "@/components/drip/drip";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LIVE, useLive, usePeople, useSignedUp } from "@/lib/live";
import { buzz } from "@/lib/native";
import { daysTo, endingFor, nextStage, PAUSE_DAYS, pounds, PROFILE_QUESTIONS, profileReady, split, STAGE_DAYS, stageDue, type Profile } from "@/lib/people";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { PreviewNote } from "./people-list";
import { Claim } from "./claim";
import { PersonCard } from "./person-card";
import { SignUp } from "./sign-up";
import { useMe } from "./use-me";
import { useBackers, useCheck } from "./use-people-sync";

export function MyProfile() {
  const { profile, saveProfile } = useGame();
  const me = useMe();
  const [editing, setEditing] = useState<"answers" | "next" | null>(null);
  const [joining, setJoining] = useState(false);
  const live = useLive();
  const signedUp = useSignedUp();
  const { me: onServer, saveError } = usePeople();
  const done = useGame((s) => s.goals.some((g) => g.id === profile?.goalId && g.doneOn));
  const chasing = useGame((s) => s.goals.some((g) => !g.archived));
  const check = useCheck();
  const today = useGame((s) => s.today);
  const listed = !!profile?.listed && (!LIVE || signedUp);
  if (!me || !profile || editing) return <Questions next={editing === "next"} onDone={() => { setEditing(null); window.scrollTo({ top: 0 }); }} />;

  // A stage with money behind it isn't over until the proof is checked, or it's too late to send any.
  const timeGone = !!profile.stage && endingFor(daysTo(stageDue(profile.stage.startsOn, profile.paused), today)) === "gone";
  const settled = !profile.claim ? timeGone : !split(me.pot, endingFor(me.daysLeft)).theirs || check?.state === "yes" || (check?.state === "no" && timeGone);

  return (
    <div className="mx-auto max-w-2xl">
      <PersonCard person={me} me />
      <div className="mt-5 panel p-4">
        <Label htmlFor="listed" className="flex min-h-11 items-center gap-3 text-base font-bold"><Switch id="listed" checked={listed} onCheckedChange={(on) => (on && live && !signedUp ? setJoining(true) : saveProfile({ ...profile, listed: on }))} /> Put me on the list</Label>
        <p className="mt-1 text-chalk-dim">People see your first name, goal, odds and these answers. Never your diary or evidence.</p>
        {live && listed && onServer?.hidden && <p className="mt-2 font-bold" role="status">You&apos;re off the list while we look into a report about your profile.</p>}
        {live && listed && saveError && <p className="mt-2 text-destructive" role="alert">The list hasn&apos;t been updated. {saveError}</p>}
      </div>
      <Dialog open={joining && !signedUp} onOpenChange={setJoining}>
        {/* Filling this in is them asking to be listed, so it goes on as soon as they're signed up. */}
        <DialogContent className="p-6"><SignUp why="Go on the list" onDone={() => saveProfile({ ...profile, listed: true })} onClose={() => setJoining(false)} /></DialogContent>
      </Dialog>
      {listed && <Backers />}
      <Claim me={me} profile={profile} check={check} />
      {done && (settled || (!profile.claim && !me.pot)) ? (
        <section className="mt-5 rounded-xl bg-pop lip-[var(--pop-lip)] p-5 text-chalk">
          <h2 className="text-3xl">What scares you next?</h2>
          <p className="mt-2">You reached this one. Put a new goal on your profile and a new pot opens.</p>
          {chasing ? <Button variant="outline" className="mt-4" onClick={() => { setEditing("answers"); window.scrollTo({ top: 0 }); }}>Choose my next goal</Button> : <Link href="/setup" className={buttonVariants({ variant: "outline", className: "mt-4" })}>Set my next goal</Link>}
        </section>
      ) : settled && (
        <section className="mt-5 rounded-xl bg-pop lip-[var(--pop-lip)] p-5 text-chalk">
          <h2 className="text-3xl">Ready for stage {me.stage + 1}?</h2>
          <p className="mt-2">Say what you&apos;ll do next and a new pot opens for {STAGE_DAYS} days.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setEditing("next"); window.scrollTo({ top: 0 }); }}>Set my next stage</Button>
        </section>
      )}
      {!profile.claim && !profile.paused && endingFor(me.daysLeft) !== "gone" && <Pause onPause={() => saveProfile({ ...profile, paused: true })} />}
      {profile.paused && <p className="mt-5 text-chalk-dim">You&apos;ve used this stage&apos;s {PAUSE_DAYS}-day pause.</p>}
      <Link href="/settings" className={buttonVariants({ variant: "outline", className: "mt-5 mr-2" })}>{signedUp ? "Change my name or email" : "Sign up or sign in"}</Link>
      {/* Editing a reached goal means swapping it, which would lose a pot that's still to be claimed. */}
      {!done && <Button variant="outline" className="mt-5" onClick={() => setEditing("answers")}>Change my answers</Button>}
      <PreviewNote />
    </div>
  );
}

function Backers() {
  const backers = useBackers();
  if (!backers.length) return null;
  return (
  <section className="mt-5 panel p-5">
    <h2 className="text-3xl">Behind you</h2>
    <ul className="mt-2 divide-y text-lg">
      {backers.map((b, i) => <li key={i} className="flex justify-between gap-4 py-2"><span>{b.name}</span><b>{pounds(b.amount)}</b></li>)}
    </ul>
  </section>
  );
}

/** For illness or injury, so nobody pushes on through something dangerous for the money. */
function Pause({ onPause }: { onPause: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <section className="mt-5 panel p-5">
      <h2 className="text-3xl">Ill or hurt?</h2>
      <p className="mt-2">Stop the clock for {PAUSE_DAYS} days. You get one each stage, so save it for when you need it.</p>
      {sure ? (
        <div className="mt-3 flex flex-wrap gap-2"><Button onClick={onPause}>Yes, use my pause</Button><Button variant="outline" onClick={() => setSure(false)}>Keep it</Button></div>
      ) : (
        <Button variant="outline" className="mt-3" onClick={() => setSure(true)}>Pause the clock</Button>
      )}
    </section>
  );
}

function Questions({ next, onDone }: { next: boolean; onDone: () => void }) {
  const { profile, saveProfile, today } = useGame();
  const me = useMe();
  const { active } = useGameView();
  const check = useCheck();
  const [draft, setDraft] = useState<Profile>(() => {
    const p = profile ?? { goalId: "", scares: "", why: "", proof: "", help: "", listed: false };
    return active.some((g) => g.id === p.goalId) ? p : { ...p, goalId: active[0]?.id ?? "" };
  });
  const goal = active.find((g) => g.id === draft.goalId);
  // A different goal starts again from stage one.
  const old = profile && draft.goalId === profile.goalId ? profile.stage : undefined;
  const n = old ? old.n + (next ? 1 : 0) : 1;
  const [target, setTarget] = useState(next || !old ? "" : old.target);
  // People backed this goal and this stage, so neither can be swapped until it's over.
  const locked = !next && !!old && !!me?.pot;
  const ready = profileReady(draft) && target.trim().length >= 3;
  const save = () => {
    if (!next && old) return saveProfile({ ...draft, stage: { ...old, target: target.trim() } });
    const startsOn = goal && goal.startsOn > today ? goal.startsOn : today;
    const won = me ? split(me.pot, endingFor(me.daysLeft)).theirs : 0;
    // Money that was never confirmed isn't won, and neither is the stage.
    const refused = won > 0 && check?.state !== "yes";
    const from = refused ? { ...draft, claim: undefined } : draft;
    saveProfile(nextStage(old ? from : { ...from, stage: undefined, past: undefined }, target.trim(), startsOn, refused ? 0 : won));
  };
  return (
    <form className="mx-auto max-w-2xl" onSubmit={(e) => { e.preventDefault(); if (!ready) return; save(); buzz("win"); onDone(); }}>
      <Drip mood="wow" className="float-right w-24 sm:w-32" />
      <h1 className="text-5xl sm:text-6xl">{next ? `Stage ${n}` : "Your ultimate goal"}</h1>
      <p className="mt-3 text-lg text-chalk-dim">{next ? "One more stretch towards the big one, with a fresh pot." : "The one that scares you. Tell people about it, and give them a reason to back you."}</p>
      {active.length > 1 && !next && !locked ? (
        <div className="clear-both pt-6">
          <p className="mb-2 font-bold">Which one is it?</p>
          <Choice label="Ultimate goal" value={draft.goalId} onChange={(goalId) => setDraft({ ...draft, goalId })} options={active.map((g) => ({ value: g.id, label: g.title }))} />
        </div>
      ) : (
        <p className="clear-both pt-6 font-heading text-4xl leading-none text-hot wrap-break-word">{goal?.title}</p>
      )}
      <div className="mt-6">
        <Label htmlFor="target" className="mb-2 block text-base font-bold">What will you have done in {STAGE_DAYS} days?</Label>
        <Textarea id="target" value={target} maxLength={120} disabled={locked} aria-describedby="target-help" placeholder={goal?.road?.[Math.min(n - 1, 2)] ?? "Run 5k without stopping"} onChange={(e) => setTarget(e.target.value)} className="bg-felt" />
        <p id="target-help" className="mt-2 text-sm text-chalk-dim">{locked ? "People have backed this, so it can't change until the stage is over." : `This is stage ${n}. Pick something you can prove. Each stage has its own pot.`}</p>
      </div>
      {PROFILE_QUESTIONS.filter(({ key }) => !next || key === "proof").map(({ key, ask, hint }) => (
        <div key={key} className="mt-6">
          <Label htmlFor={key} className="mb-2 block text-base font-bold">{ask}</Label>
          <Textarea id={key} value={draft[key]} maxLength={140} placeholder={hint} disabled={locked && key === "proof"} aria-describedby={key === "proof" ? "proof-help" : undefined} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className="bg-felt" />
          {key === "proof" && <p id="proof-help" className="mt-2 text-sm text-chalk-dim">{locked ? "People backed you on this, so it can't change until the stage is over." : "If people back you, you'll email us photos of this before you get the money. Pick something that shows up in one."}</p>}
        </div>
      ))}
      <p className="mt-5 text-chalk-dim">{draft.listed ? "You're on the list, so everyone will see this." : "Nobody else sees this until you go on the list."}</p>
      <Button type="submit" size="lg" className="mt-4 w-full" disabled={!ready}>{next ? `Start stage ${n}` : "Save my profile"}</Button>
    </form>
  );
}
