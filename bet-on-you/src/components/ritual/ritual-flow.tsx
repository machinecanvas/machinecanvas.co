"use client";

import Link from "next/link";
import { useState } from "react";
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

type Stage = RitualStage | "water";

const PARTS = ["Water", "Steam", "Ice", "Done"];
const PART_OF: Record<Stage, number> = { water: 0, steam: 1, tray: 2, freezing: 2, cube: 3, done: 3 };

const COPY: Record<Exclude<Stage, "water">, { title: string; body: string; action: string }> = {
  steam: {
    title: "Let it rise",
    body: "Put the kettle on. As it boils, stand back and watch the steam. See it carrying your intention up and out into the universe.",
    action: "It's out there",
  },
  tray: {
    title: "Give it a shape",
    body: "Let the water cool, then pour some into an ice tray. Put it in the freezer.",
    action: "It's in the freezer",
  },
  freezing: {
    title: "It's setting solid",
    body: "What was a thought is turning into solid matter. Come back when it's frozen.",
    action: "It's frozen",
  },
  cube: {
    title: "It is done",
    body: "Take the ice cube and let it melt in your mouth. Feel it as already real. This is you confirming it.",
    action: "Confirmed",
  },
  done: {
    title: "It's yours",
    body: "You've set it, sent it, and sealed it. Now take today's step towards it.",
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
  const stage: Stage = current?.stage ?? "water";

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

function SetIntention({ onSet }: { onSet: (words: string) => void }) {
  const { active } = useGameView();
  const [draft, setDraft] = useState<string | null>(null);
  const words = draft ?? active[0]?.statement ?? "";
  return (
    <>
      <div className="py-6"><Scene stage="water" words={words} frozen={0} /></div>
      <h1 className="text-5xl font-black sm:text-6xl">Put it in the water</h1>
      <p className="mt-3 text-lg">Fill the kettle. As the water runs in, say your intention as if it&apos;s already true.</p>
      <Label htmlFor="intention" className="mt-5 mb-2 block text-base font-bold">Your intention</Label>
      <Textarea id="intention" value={words} maxLength={80} onChange={(e) => setDraft(e.target.value)} className="min-h-20 bg-felt text-xl text-chalk" />
      <Button variant="paper" size="lg" className="mt-4 w-full" disabled={words.trim().length < 3} onClick={() => onSet(words.trim())}>It&apos;s in the water</Button>
    </>
  );
}

function Running({ ritual, now, onNext, onDrop, onAgain }: { ritual: Ritual; now: number; onNext: () => void; onDrop: () => void; onAgain: () => void }) {
  const { title, body, action } = COPY[ritual.stage as Exclude<Stage, "water">];
  return (
    <>
      <div className="py-6"><Scene stage={ritual.stage} words={ritual.intention} frozen={freezeProgress(ritual, now)} /></div>
      <div role="status">
        <h1 className="text-5xl font-black sm:text-6xl">{title}</h1>
        <p className="sr-only">Your intention: {ritual.intention}</p>
        <p className="mt-3 text-lg">{body}</p>
        {ritual.stage === "freezing" && ritual.frozenAt && <p className="mt-2 font-bold">Should be solid by about {formatTime(ritual.frozenAt + FREEZE_MS)}.</p>}
      </div>
      {ritual.stage === "done" ? (
        <div className="mt-5 grid gap-2">
          <Link href="/" className={cn(buttonVariants({ variant: "paper", size: "lg" }))}>Take today&apos;s step</Link>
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
