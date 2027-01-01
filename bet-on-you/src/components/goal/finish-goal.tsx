"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/drip/confetti";
import { Drip } from "@/components/drip/drip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { effort, timeUp } from "@/lib/check-in";
import { formatDay } from "@/lib/dates";
import { PEOPLE } from "@/lib/edition";
import { play } from "@/lib/sound";
import { useGame } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";

const count = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;
const spent = (minutes: number) => (minutes < 60 ? count(minutes, "minute") : count(Math.round(minutes / 60), "hour"));

/** Asks once, because it takes the goal's steps away. */
export function FinishGoal({ goal, className }: { goal: Goal; className?: string }) {
  const finishGoal = useGame((s) => s.finishGoal);
  const [sure, setSure] = useState(false);
  return (
    <>
      <Button className={className} onClick={() => setSure(true)}>I&apos;ve reached this goal</Button>
      <Dialog open={sure} onOpenChange={setSure}>
        <DialogContent className="p-6">
          <DialogTitle className="pr-10">You&apos;ve really done it?</DialogTitle>
          <DialogDescription className="text-base text-chalk">{goal.title}. Its steps stop, and it goes up with your wins for good.</DialogDescription>
          <Button size="lg" onClick={() => finishGoal(goal.id)}>Yes, I did it</Button>
          <Button variant="outline" onClick={() => setSure(false)}>Not quite yet</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** When the time they gave a goal runs out. It never just fades away. */
export function TimeUp() {
  const { active, today } = useGameView();
  const moreTime = useGame((s) => s.moreTime);
  return active.filter((g) => timeUp(g, today)).map((g) => (
    <section key={g.id} className="rounded-xl bg-pop lip-[var(--pop-lip)] p-5" aria-label={`Time's up: ${g.title}`}>
      <h2 className="text-3xl">Did you make it?</h2>
      <p className="mt-2 leading-snug">The time you gave <b>{g.title}</b> is up. If you&apos;re not there yet, that&apos;s fine. Take another month.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <FinishGoal goal={g} />
        <Button variant="outline" onClick={() => moreTime(g.id)}>One more month</Button>
      </div>
    </section>
  ));
}

/** The biggest win there is. */
export function FinishOverlay() {
  const { finished, goals, days, settings, profile, seeFinish } = useGame();
  const router = useRouter();
  const goal = goals.find((g) => g.id === finished);
  useEffect(() => { if (finished) play("fanfare"); }, [finished]);
  if (!goal) return null;
  const { steps, days: showed, minutes } = effort(goal.id, days);
  const pot = PEOPLE && profile?.goalId === goal.id && profile.stage && !profile.claim && profile.listed;
  const leave = (to: string) => { seeFinish(); router.push(to); };
  return (
    <Dialog open onOpenChange={(open) => !open && seeFinish()}>
      <DialogContent showCloseButton={false} className="overflow-visible bg-transparent p-0 ring-0 sm:max-w-md">
        <Confetti />
        <div className="slip-paper torn relative">
          <div className="px-7 py-8 text-center [@media(max-height:700px)]:py-4">
            <Drip mood="cheer" hat="crown" className="mx-auto mb-3 w-36 [@media(max-height:700px)]:w-20" />
            <DialogTitle className="text-6xl text-steel [@media(max-height:700px)]:text-5xl">{settings.name ? `${settings.name}, you did it!` : "You did it!"}</DialogTitle>
            <DialogDescription className="mt-3 text-xl font-bold text-slip-ink wrap-break-word">{goal.title}</DialogDescription>
            {steps > 0 && <p className="perforated mt-6 pt-6 text-lg [@media(max-height:700px)]:mt-3 [@media(max-height:700px)]:pt-3 [@media(max-height:700px)]:text-base">That took {count(steps, "step")} over {count(showed, "day")}, and {spent(minutes)} of your life. You backed yourself, and you were right.</p>}
            <div className="mt-8 grid gap-2 [@media(max-height:700px)]:mt-4">
              {pot ? <Button variant="paper" size="lg" onClick={() => leave("/me")}>Show my proof</Button> : <Button variant="paper" size="lg" onClick={() => leave("/payouts")}>See my wins</Button>}
              <Button variant="ghost" className="hover:bg-slip-shade hover:text-slip-ink" onClick={() => leave("/setup")}>Dream up the next one</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Goals reached, at the top of the wins. */
export function Trophies() {
  const { goals, days } = useGame();
  const done = goals.filter((g) => g.doneOn).sort((a, b) => b.doneOn!.localeCompare(a.doneOn!));
  if (!done.length) return null;
  return (
    <section className="mb-10">
      <h2 className="text-3xl">Goals you&apos;ve reached</h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {done.map((g) => (
          <li key={g.id} className="flex items-center gap-4 rounded-xl bg-pop lip-[var(--pop-lip)] p-4">
            <Drip mood="cheer" hat="crown" still className="w-16 shrink-0" />
            <span className="min-w-0"><b className="block font-heading text-3xl leading-none font-normal wrap-break-word">{g.title}</b><span className="mt-1 block">{formatDay(g.doneOn!, { day: "numeric", month: "long", year: "numeric" })}, {count(effort(g.id, days).steps, "step")}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
