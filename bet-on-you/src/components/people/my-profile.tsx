"use client";

import { useState } from "react";
import { Choice } from "@/components/choice";
import { Confetti } from "@/components/drip/confetti";
import { Drip } from "@/components/drip/drip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { LIVE, useLive, usePeople, useSignedUp } from "@/lib/live";
import { buzz } from "@/lib/native";
import { play } from "@/lib/sound";
import { clock, endingFor, PAUSE_DAYS, pounds, PROFILE_QUESTIONS, profileReady, split, type Profile } from "@/lib/people";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { PreviewNote } from "./people-list";
import { PersonCard } from "./person-card";
import { SignUp } from "./sign-up";
import { useMe } from "./use-me";
import { useBackers } from "./use-people-sync";

export function MyProfile() {
  const { profile, saveProfile } = useGame();
  const me = useMe();
  const [editing, setEditing] = useState(false);
  const [joining, setJoining] = useState(false);
  const live = useLive();
  const signedUp = useSignedUp();
  const { me: onServer, saveError } = usePeople();
  const listed = !!profile?.listed && (!LIVE || signedUp);
  if (!me || !profile || editing) return <Questions onDone={() => { setEditing(false); window.scrollTo({ top: 0 }); }} />;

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
      <Claim name={me.name} pot={me.pot} daysLeft={me.daysLeft} profile={profile} />
      {!profile.claim && !profile.paused && endingFor(me.daysLeft) !== "gone" && <Pause onPause={() => saveProfile({ ...profile, paused: true })} />}
      {profile.paused && <p className="mt-5 text-chalk-dim">You&apos;ve used your {PAUSE_DAYS}-day pause.</p>}
      <Button variant="outline" className="mt-5" onClick={() => setEditing(true)}>Change my answers</Button>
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

/** The finish: say it's done, show the proof, and the money is theirs. */
function Claim({ name, pot, daysLeft, profile }: { name: string; pot: number; daysLeft: number; profile: Profile }) {
  const saveProfile = useGame((s) => s.saveProfile);
  const today = useGame((s) => s.today);
  const live = useLive();
  const { theirs, cause } = split(pot, endingFor(daysLeft));
  const [open, setOpen] = useState(false);
  const [cheer, setCheer] = useState(false);
  const [proof, setProof] = useState("");
  const ready = proof.trim().length >= 3;
  if (profile.claim) return (
    <section className="panel-slip relative mt-5 p-5 text-slip-ink" role="status">
      {cheer && <Confetti />}
      <Drip mood="cheer" hat="crown" className="float-right w-24" />
      <h2 className="text-5xl text-steel">{name}, you did it!</h2>
      <p className="mt-3 text-lg">{theirs ? `Once your proof is checked, ${pounds(theirs)} ${live ? "of practice money is yours" : "goes to your bank"}.${cause ? ` The other ${pounds(cause)} goes to a good cause.` : ""}` : "You backed yourself, and you were right."}</p>
      <p className="mt-3 wrap-break-word"><b>Your proof:</b> {profile.claim.proof}</p>
      <Button variant="ghost" className="mt-2 -ml-3 underline underline-offset-4 hover:bg-slip-shade hover:text-slip-ink" onClick={() => { setCheer(false); saveProfile({ ...profile, claim: undefined }); }}>I&apos;m not there yet</Button>
    </section>
  );
  return (
    <section className="panel-slip mt-5 p-5 text-slip-ink">
      <h2 className="text-4xl">Made it?</h2>
      {open ? (
        <form onSubmit={(e) => { e.preventDefault(); if (!ready) return; saveProfile({ ...profile, claim: { proof: proof.trim(), on: today } }); setOpen(false); setCheer(true); play("fanfare"); }}>
          <Label htmlFor="claim" className="mt-3 mb-1 block text-base font-bold">Show everyone your proof</Label>
          <p id="claim-help" className="mb-2 text-slip-dim">You said: {profile.proof}</p>
          <Textarea id="claim" aria-describedby="claim-help" value={proof} maxLength={300} onChange={(e) => setProof(e.target.value)} placeholder="What happened, or a link to it" className="bg-felt text-chalk" />
          <Button type="submit" variant="paper" size="lg" className="mt-4 w-full" disabled={!ready}>Send my proof</Button>
        </form>
      ) : (
        <>
          <p className="mt-2 mb-4">{theirs ? `Show your proof and ${pounds(theirs)} is yours. ${clock(daysLeft, pot)}.` : cause ? `Your ${pounds(cause)} went to a good cause, but the goal is still yours. Finish it anyway.` : "Show your proof and shout about it."}</p>
          <Button variant="paper" size="lg" className="w-full" onClick={() => setOpen(true)}>I&apos;ve done it</Button>
        </>
      )}
    </section>
  );
}

/** For illness or injury, so nobody pushes on through something dangerous for the money. */
function Pause({ onPause }: { onPause: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <section className="mt-5 panel p-5">
      <h2 className="text-3xl">Ill or hurt?</h2>
      <p className="mt-2">Stop the clock for {PAUSE_DAYS} days. You can do it once, so save it for when you need it.</p>
      {sure ? (
        <div className="mt-3 flex flex-wrap gap-2"><Button onClick={onPause}>Yes, use my pause</Button><Button variant="outline" onClick={() => setSure(false)}>Keep it</Button></div>
      ) : (
        <Button variant="outline" className="mt-3" onClick={() => setSure(true)}>Pause the clock</Button>
      )}
    </section>
  );
}

function Questions({ onDone }: { onDone: () => void }) {
  const { profile, saveProfile } = useGame();
  const { active } = useGameView();
  const [draft, setDraft] = useState<Profile>(() => {
    const p = profile ?? { goalId: "", scares: "", why: "", proof: "", help: "", listed: false };
    return active.some((g) => g.id === p.goalId) ? p : { ...p, goalId: active[0]?.id ?? "" };
  });
  const goal = active.find((g) => g.id === draft.goalId);
  return (
    <form className="mx-auto max-w-2xl" onSubmit={(e) => { e.preventDefault(); if (!profileReady(draft)) return; saveProfile(draft); buzz("win"); onDone(); }}>
      <Drip mood="wow" className="float-right w-24 sm:w-32" />
      <h1 className="text-5xl sm:text-6xl">Your ultimate goal</h1>
      <p className="mt-3 text-lg text-chalk-dim">The one that scares you. Tell people about it, and give them a reason to back you.</p>
      {active.length > 1 ? (
        <div className="clear-both pt-6">
          <p className="mb-2 font-bold">Which one is it?</p>
          <Choice label="Ultimate goal" value={draft.goalId} onChange={(goalId) => setDraft({ ...draft, goalId })} options={active.map((g) => ({ value: g.id, label: g.title }))} />
        </div>
      ) : (
        <p className="clear-both pt-6 font-heading text-4xl leading-none text-hot wrap-break-word">{goal?.title}</p>
      )}
      {PROFILE_QUESTIONS.map(({ key, ask, hint }) => (
        <div key={key} className="mt-6">
          <Label htmlFor={key} className="mb-2 block text-base font-bold">{ask}</Label>
          <Textarea id={key} value={draft[key]} maxLength={140} placeholder={hint} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className="bg-felt" />
        </div>
      ))}
      <p className="mt-5 text-chalk-dim">Nobody else sees this until you go on the list.</p>
      <Button type="submit" size="lg" className="mt-4 w-full" disabled={!profileReady(draft)}>Save my profile</Button>
    </form>
  );
}
