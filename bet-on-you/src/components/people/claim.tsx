"use client";

import { useEffect, useState } from "react";
import { Confetti } from "@/components/drip/confetti";
import { Drip } from "@/components/drip/drip";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLive, usePeople } from "@/lib/live";
import { clock, endingFor, pounds, proofCode, split, type Check, type Person, type Profile } from "@/lib/people";
import { play } from "@/lib/sound";
import { useGame } from "@/lib/store";
import { cn } from "@/lib/utils";

/** The finish: say it's done, then send photos for a person to check before any money moves. */
export function Claim({ me, profile, check }: { me: Person; profile: Profile; check: Check | null }) {
  const saveProfile = useGame((s) => s.saveProfile);
  const today = useGame((s) => s.today);
  const live = useLive();
  const claimed = !!profile.claim;
  // The admin may have decided since the app was opened.
  useEffect(() => { if (live && claimed) void usePeople.getState().load(); }, [live, claimed]);
  const { theirs, cause } = split(me.pot, endingFor(me.daysLeft));
  const [open, setOpen] = useState(false);
  const [cheer, setCheer] = useState(false);
  const [said, setSaid] = useState("");
  const ready = said.trim().length >= 3;
  const undo = <Button variant="ghost" className="mt-2 -ml-3 underline underline-offset-4 hover:bg-slip-shade hover:text-slip-ink" onClick={() => { setCheer(false); saveProfile({ ...profile, claim: undefined }); }}>I&apos;m not there yet</Button>;

  if (profile.claim && theirs > 0 && check?.state !== "yes") return <SendPhotos theirs={theirs} profile={profile} check={check}>{undo}</SendPhotos>;
  if (profile.claim) return (
    <section className="panel-slip relative mt-5 p-5 text-slip-ink" role="status">
      {cheer && <Confetti />}
      <Drip mood="cheer" hat="crown" className="float-right w-24" />
      <h2 className="text-5xl text-steel">{me.name}, you did it!</h2>
      <p className="mt-3 text-lg">{theirs ? `We've checked your proof. ${pounds(theirs)} ${live ? "of practice money is yours" : "goes to your bank"}.${cause ? ` The other ${pounds(cause)} goes to a good cause.` : ""}` : "You backed yourself, and you were right."}</p>
      <p className="mt-3 wrap-break-word"><b>What you said:</b> {profile.claim.proof}</p>
      {!theirs && undo}
    </section>
  );
  return (
    <section className="panel-slip mt-5 p-5 text-slip-ink">
      <h2 className="text-4xl">Made it?</h2>
      {open ? (
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          // On the real list the server picks the code.
          saveProfile({ ...profile, claim: { proof: said.trim(), on: today, ...(!live && theirs > 0 && { check: { code: proofCode(), state: "waiting", note: null, to: null } }) } });
          setOpen(false);
          setCheer(true);
          play("fanfare");
        }}>
          <Label htmlFor="claim" className="mt-3 mb-1 block text-base font-bold">Tell everyone how it went</Label>
          <p id="claim-help" className="mb-2 text-slip-dim">{theirs ? "Everyone can read this. Your photos come next, and only we see those." : "Everyone can read this."}</p>
          <Textarea id="claim" aria-describedby="claim-help" value={said} maxLength={300} onChange={(e) => setSaid(e.target.value)} placeholder="What happened, or a link to it" className="bg-felt text-chalk" />
          <Button type="submit" variant="paper" size="lg" className="mt-4 w-full" disabled={!ready}>{theirs ? "Next, my photos" : "Tell them"}</Button>
        </form>
      ) : (
        <>
          <p className="mt-2 mb-4">{theirs ? `Send us your proof. Once we've checked it, ${pounds(theirs)} is yours. ${clock(me.daysLeft, me.pot)}.` : cause ? `Your ${pounds(cause)} went to a good cause, but the goal is still yours.` : "Tell everyone and shout about it."}</p>
          <Button variant="paper" size="lg" className="w-full" onClick={() => setOpen(true)}>I&apos;ve done it</Button>
        </>
      )}
    </section>
  );
}

function SendPhotos({ theirs, profile, check, children }: { theirs: number; profile: Profile; check: Check | null; children: React.ReactNode }) {
  const live = useLive();
  const saveProfile = useGame((s) => s.saveProfile);
  const { saveError, again } = usePeople();
  const decide = (state: Check["state"], note: string | null) => check && profile.claim && saveProfile({ ...profile, claim: { ...profile.claim, check: { ...check, state, note } } });
  if (!check) return (
    <section className="panel-slip mt-5 p-5 text-slip-ink" role="status">
      <h2 className="text-4xl">{saveError ? "That didn't send" : "Getting your code…"}</h2>
      {saveError && <><p className="mt-2 text-lg">{saveError}</p><Button variant="paper" className="mt-4" onClick={again}>Try again</Button></>}
      <div>{children}</div>
    </section>
  );
  const mail = `mailto:${check.to}?subject=${encodeURIComponent(`Proof ${check.code}`)}&body=${encodeURIComponent(`Stage: ${profile.stage?.target}\nMy proof: ${profile.proof}\n\nMy photos are attached.`)}`;
  return (
    <>
      <section className="panel-slip mt-5 p-5 text-slip-ink">
        <div role="status">
          <h2 className="text-4xl">{check.state === "no" ? "We need a bit more" : "Now show us"}</h2>
          <p className="mt-2 text-lg">{check.state === "no" ? (check.note ?? "We couldn't tell from what you sent.") : `A real person looks at every one. When they say yes, ${pounds(theirs)} is yours.`}</p>
        </div>
        <p className="mt-5 text-slip-dim">Your code</p>
        <p className="figures text-7xl leading-none text-steel" aria-label={[...check.code].join(" ")}>{check.code}</p>
        <ol className="mt-5 grid list-decimal gap-3 pl-6 text-lg leading-snug">
          <li>Write the code on a piece of paper.</li>
          <li>Take a new photo or video with the paper next to your proof. You promised: <b className="wrap-break-word">{profile.proof}</b></li>
          <li>Email it to {check.to ? <b className="wrap-anywhere select-text">{check.to}</b> : "us"} with the code as the subject. Add anything else that helps, like your results.</li>
        </ol>
        {check.to && <a href={mail} className={cn(buttonVariants({ variant: "paper", size: "lg" }), "mt-5 w-full")}>Email my photos</a>}
        <p className="mt-4 text-slip-dim">Only we see your photos. Cover up anything private, like your address or bank details.</p>
        {children}
      </section>
      {!live && (
        <section className="mt-5 panel p-5">
          <h2 className="text-3xl">Try the admin&apos;s side</h2>
          <p className="mt-2">Preview only. In the real app the admin gets an email with the details, looks at the photos, and picks one of these.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => { decide("yes", null); play("fanfare"); }}>Yes, they did it</Button>
            <Button variant="outline" onClick={() => decide("no", "We can't see the code in your photo. Can you take another one?")}>Not enough proof</Button>
          </div>
        </section>
      )}
    </>
  );
}
