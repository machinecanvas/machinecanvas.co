"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatTime } from "@/lib/dates";
import { activeRitual, freezeProgress, FREEZE_MS, type Ritual, type RitualStage } from "@/lib/ritual";
import { askToNotify, buzz, isApp } from "@/lib/native";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { Scene } from "./scene";

type Stage = RitualStage | "intention";

const PARTS = ["Intention", "Water", "Steam", "Ice", "Done"];
const PART_OF: Record<Stage, number> = { intention: 0, speak: 1, steam: 2, tray: 3, freezing: 3, cube: 4, done: 4 };

const COPY: Record<RitualStage, { title: string; body: string; action: string }> = {
  speak: {
    title: "Speak your intention into the water",
    body: "Fill the kettle. Hold it close and say your intention out loud, slowly, as if it's already true. Feel every word go in.",
    action: "I've spoken it",
  },
  steam: {
    title: "Let it rise",
    body: "Put the kettle on and stand back. The steam has no shape, so it could become anything. Watch it carry your intention out into the universe.",
    action: "It's out there",
  },
  tray: {
    title: "Pour in your belief",
    body: "Let the water cool, then pour some into an ice tray. Your thought has a shape now. It's something you believe. Put it in the freezer.",
    action: "It's in the freezer",
  },
  freezing: {
    title: "It's becoming real",
    body: "First a thought, then a belief, now solid matter you can hold. Come back when it's frozen.",
    action: "It's frozen",
  },
  cube: {
    title: "It is done",
    body: "Let the ice cube melt in your mouth. As it goes, it becomes part of you. You and the life you asked for are one.",
    action: "Confirmed",
  },
  done: {
    title: "It's yours",
    body: "You've spoken it, sent it and sealed it. Now take today's step, and keep an eye out for the evidence.",
    action: "",
  },
};

export function RitualFlow() {
  const rituals = useGame((s) => s.rituals);
  const { startRitual, advanceRitual, dropRitual } = useGame.getState();
  const now = useNow();
  // The one just confirmed stays on screen until they start another.
  const [justDone, setJustDone] = useState<string | null>(null);
  const current = activeRitual(rituals) ?? rituals.find((r) => r.id === justDone) ?? null;
  const sealed = rituals.filter((r) => r.stage === "done" && r.id !== current?.id);
  const stage: Stage = current?.stage ?? "intention";

  // Each stage opens on its picture, so go back up to it.
  const shown = useRef(stage);
  useEffect(() => {
    if (shown.current === stage) return;
    shown.current = stage;
    window.scrollTo({ top: 0 });
  }, [stage]);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
      <section className="overflow-clip rounded-xl bg-slip p-5 text-slip-ink sm:p-8">
        <ol className="flex gap-1.5" aria-label="Ritual progress">
          {PARTS.map((p, i) => (
            <li key={p} className="flex-1" aria-current={i === PART_OF[stage] ? "step" : undefined}>
              <div className={cn("h-2 rounded-xs", i <= PART_OF[stage] ? "bg-steel" : "bg-slip-shade")} />
              <span className={cn("text-sm", i === PART_OF[stage] ? "font-bold" : "text-slip-dim")}>{p}</span>
            </li>
          ))}
        </ol>
        {current ? (
          <Running
            key={current.stage}
            ritual={current}
            now={now}
            onNext={() => {
              buzz("win");
              // The first moment an alert is any use, so the first time to ask.
              if (current.stage === "tray" && isApp()) void askToNotify().then(() => useGame.setState({}));
              if (current.stage === "cube") setJustDone(current.id);
              advanceRitual();
            }}
            onDrop={dropRitual}
            onAgain={() => setJustDone(null)}
          />
        ) : (
          <SetIntention onSet={startRitual} />
        )}
      </section>

      <section className="rounded-xl bg-felt p-5">
        <h2 className="text-3xl">Sealed</h2>
        {sealed.length ? (
          <ul className="mt-3 grid gap-2">
            {sealed.map((r) => (
              <li key={r.id} className="rounded-lg bg-ice p-4">
                <p className="font-heading text-2xl leading-none font-extrabold wrap-break-word">{r.intention}</p>
                {r.why && <p className="mt-2 leading-snug wrap-break-word">{r.why}</p>}
                {r.doneAt && <p className="mt-1 text-chalk-dim">{new Date(r.doneAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-chalk-dim">Every intention you confirm is kept here, so you can look back at what you called in.</p>
        )}
      </section>
    </div>
  );
}

function SetIntention({ onSet }: { onSet: (words: string, why: string) => void }) {
  const { active } = useGameView();
  const [draft, setDraft] = useState<string | null>(null);
  const [why, setWhy] = useState("");
  const words = draft ?? active[0]?.statement ?? "";
  const ready = words.trim().length >= 3 && why.trim().length >= 3;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready) onSet(words.trim(), why.trim()); }}>
      <div className="mx-auto max-w-52 pt-6 pb-4"><Scene stage="intention" words="" frozen={0} /></div>
      <h1 className="text-5xl font-black sm:text-6xl">Set your intention</h1>
      <p className="mt-3 text-lg">Get really clear before you touch the water. The more exact you are, the easier it is to see.</p>
      <Label htmlFor="intention" className="mt-5 mb-1 block text-base font-bold">What do you want, exactly?</Label>
      <p id="intention-help" className="mb-2 text-slip-dim">Say it as if you already have it. Add the place, the amount or the date.</p>
      <Textarea id="intention" aria-describedby="intention-help" value={words} maxLength={100} onChange={(e) => setDraft(e.target.value)} className="min-h-20 bg-felt text-xl text-chalk" />
      <Label htmlFor="why" className="mt-5 mb-1 block text-base font-bold">Why do you want it?</Label>
      <p id="why-help" className="mb-2 text-slip-dim">What will it give you? How will it feel?</p>
      <Textarea id="why" aria-describedby="why-help" value={why} maxLength={200} onChange={(e) => setWhy(e.target.value)} className="min-h-20 bg-felt text-lg text-chalk" />
      <Button type="submit" variant="paper" size="lg" className="mt-4 w-full" disabled={!ready}>That&apos;s what I want</Button>
    </form>
  );
}

function Running({ ritual, now, onNext, onDrop, onAgain }: { ritual: Ritual; now: number; onNext: () => void; onDrop: () => void; onAgain: () => void }) {
  const { title, body, action } = COPY[ritual.stage];
  return (
    <>
      <div className="py-6"><Scene stage={ritual.stage} words={ritual.intention} frozen={freezeProgress(ritual, now)} /></div>
      <div role="status">
        <h1 className="text-5xl font-black sm:text-6xl">{title}</h1>
        <p className="sr-only">Your intention: {ritual.intention}</p>
        <p className="mt-3 text-lg">{body}</p>
        {ritual.stage === "speak" && <p className="mt-4 rounded-lg bg-slip-shade p-4 font-heading text-3xl leading-none font-extrabold text-steel wrap-break-word" aria-hidden>{ritual.intention}</p>}
        {ritual.why && (ritual.stage === "steam" || ritual.stage === "cube") && <p className="mt-3 text-lg wrap-break-word"><b>Your why:</b> {ritual.why}</p>}
        {ritual.stage === "freezing" && ritual.frozenAt && <p className="mt-2 font-bold">Should be solid by about {formatTime(ritual.frozenAt + FREEZE_MS)}.</p>}
      </div>
      {ritual.stage === "done" ? (
        <div className="mt-5 grid gap-2">
          <Link href="/" className={cn(buttonVariants({ variant: "paper", size: "lg" }))}>Take today&apos;s step</Link>
          <Link href="/daydream" className={cn(buttonVariants({ variant: "ghost" }), "hover:bg-slip-shade hover:text-slip-ink")}>Daydream about it</Link>
          <Button variant="ghost" className="hover:bg-slip-shade hover:text-slip-ink" onClick={onAgain}>Set another intention</Button>
        </div>
      ) : (
        <div className="mt-5 grid gap-2">
          <Button variant="paper" size="lg" onClick={onNext}>{action}</Button>
          <Button variant="ghost" className="hover:bg-slip-shade hover:text-slip-ink" onClick={onDrop}>Start over</Button>
        </div>
      )}
    </>
  );
}
