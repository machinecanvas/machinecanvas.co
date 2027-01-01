"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Drip } from "@/components/drip/drip";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { activeRitual } from "@/lib/ritual";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

type Mode = "day" | "night";

const PROMPTS: Record<Mode, string[]> = {
  day: [
    "Let your eyes go soft. Let your mind wander.",
    "It's already happened. You have it. Where are you?",
    "Look around. What can you see?",
    "What can you hear? What's the air like?",
    "Who's with you? What do their faces look like?",
    "Don't work out how you got here. Just be here.",
    "What does today look like, now this is your life?",
    "Notice how it feels in your body. Let it get bigger.",
    "Play with it, like you did when you were a child.",
    "Stay as long as you like.",
  ],
  night: [
    "Get comfortable. Let your eyes close when they want to.",
    "Breathe out slowly. There's nothing left to do today.",
    "Step into the scene. See it through your own eyes.",
    "It's already yours. Look around you.",
    "Feel the warmth of it. Feel how glad you are.",
    "Let it carry you off to sleep.",
  ],
};

/** Long enough to picture each one before the next arrives. */
const PROMPT_MS = 22_000;

const COPY: Record<Mode, { title: string; body: string; action: string }> = {
  day: {
    title: "See it as done",
    body: "Stop trying for a few minutes and let your mind wander into the life you want. Skip the how. Go straight to how it feels to be there.",
    action: "Start daydreaming",
  },
  night: {
    title: "Drift off in it",
    body: "The minutes before sleep are when your mind is most open. Live the scene in the first person as you go under. The screen goes dark by itself.",
    action: "Start drifting off",
  },
};

export function Daydream() {
  const { active } = useGameView();
  const ritual = activeRitual(useGame((s) => s.rituals));
  const count = useGame((s) => s.daydreams[s.today] ?? 0);
  const daydream = useGame((s) => s.daydream);
  const hour = new Date(useNow()).getHours();
  const [picked, setPicked] = useState<Mode | null>(null);
  const [minutes, setMinutes] = useState(5);
  const [running, setRunning] = useState(false);
  const mode = picked ?? (hour >= 21 || hour < 4 ? "night" : "day");
  const words = ritual?.intention ?? active[0]?.statement ?? "";

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
      <section className="panel-slip p-5 text-slip-ink sm:p-8">
        <Drip form="cloud" mood="sleep" className="float-right -mt-4 w-28" />
        <h1 className="text-5xl font-black sm:text-6xl">{COPY[mode].title}</h1>
        <p className="mt-3 text-lg">{COPY[mode].body}</p>
        <p className="mt-5 rounded-lg bg-slip-shade p-4 font-heading text-3xl leading-none font-extrabold text-steel wrap-break-word">{words}</p>
        <div className="mt-5 grid gap-4 rounded-lg bg-felt p-4 text-chalk">
          <Choice label="When" value={mode} options={[{ value: "day", label: "Daytime" }, { value: "night", label: "Falling asleep" }]} onChange={setPicked} />
          <Choice label="How long" value={minutes} options={[2, 5, 10].map((m) => ({ value: m, label: `${m} min` }))} onChange={setMinutes} />
        </div>
        <Button variant="paper" size="lg" className="mt-4 w-full" onClick={() => { daydream(); setRunning(true); }}>{COPY[mode].action}</Button>
      </section>

      <section className="panel p-5">
        <p className="figures text-7xl text-hot">{count}</p>
        <h2 className="mt-1 text-3xl">{count === 1 ? "daydream today" : "daydreams today"}</h2>
        <p className="mt-2 text-chalk-dim">The more often, the better. A walk, a shower or a cup of tea all work, and you don&apos;t need your phone. Just never while you&apos;re driving.</p>
        <Button variant="outline" className="mt-3" onClick={daydream}>I did one without the app</Button>
      </section>

      {running && <Session mode={mode} minutes={minutes} words={words} onClose={() => setRunning(false)} />}
    </div>
  );
}

function Session({ mode, minutes, words, onClose }: { mode: Mode; minutes: number; words: string; onClose: () => void }) {
  const [startedAt] = useState(Date.now);
  const [now, setNow] = useState(startedAt);
  const night = mode === "night";
  const over = now - startedAt >= minutes * 60_000;
  const prompts = PROMPTS[mode];
  const step = Math.floor((now - startedAt) / PROMPT_MS);
  // At night the words stop and the screen stays dark. By day the last few keep coming round.
  const dark = night && (over || step >= prompts.length);
  const line = step < prompts.length ? prompts[step] : prompts[1 + ((step - 1) % (prompts.length - 1))];

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Keeps the screen on by day, where the phone allows it. At night it should go off.
  useEffect(() => {
    if (night) return;
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    navigator.wakeLock?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {});
    return () => { gone = true; void lock?.release(); };
  }, [night]);

  return (
    <DialogPrimitive.Root open onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup className={cn("fixed inset-0 z-50 overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none transition-colors duration-[3000ms]", dark ? "bg-black text-slip-dim" : night ? "bg-chalk text-slip-dim" : "bg-ice text-chalk")}>
          <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-between gap-8 px-6 py-10">
            <DialogPrimitive.Title className={cn("font-heading text-3xl leading-none font-extrabold transition-opacity duration-[3000ms] wrap-break-word", dark && "opacity-0")}>{words}</DialogPrimitive.Title>
            <Drip form="cloud" mood="sleep" className={cn("mx-auto w-40 transition-opacity duration-[3000ms]", dark && "opacity-0")} />
            <div className="grid min-h-60 items-center" aria-live="polite">
              <AnimatePresence mode="wait">
                {!dark && (
                  <motion.p key={over ? "over" : step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5 }} className="font-heading text-5xl leading-[0.95] font-black text-balance sm:text-6xl">
                    {over ? "Bring that feeling back with you." : line}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <Button variant={night ? "ghost" : "default"} size="lg" className={cn("w-full transition-opacity duration-[3000ms]", night && "hover:bg-transparent hover:text-slip-ink", dark && "opacity-30")} onClick={onClose}>{over && !night ? "I'm back" : "Stop"}</Button>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
