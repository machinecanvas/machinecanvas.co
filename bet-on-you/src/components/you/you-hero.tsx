"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Drip } from "@/components/drip/drip";
import { Wardrobe } from "@/components/drip/wardrobe";
import { cheer, greeting } from "@/lib/cheer";
import { buzz } from "@/lib/native";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { useNow } from "@/lib/use-now";

/** The words the opening moment and the home screen share. */
export function useYou() {
  const name = useGame((s) => s.settings.name);
  const days = useGame((s) => s.days);
  const { active, streak, landed } = useGameView();
  const hour = new Date(useNow()).getHours();
  return {
    hour,
    hello: greeting(hour, name),
    statements: active.map((g) => g.statement),
    line: cheer({
      streak,
      landed,
      legs: Object.values(days).reduce((n, d) => n + d.legs.filter((l) => l.doneAt).length, 0),
    }),
  };
}

/** What Drip says when it's poked. */
const POKES = ["Hee! That tickles.", "You've got this. I can feel it in my water.", "Go on. One little step.", "I'm rooting for you.", "Look at you, showing up.", "Drip, drip, hooray!"];

/** The person first, and Drip cheering them on. Kept short, so today's steps show without scrolling. */
export function YouHero() {
  const { hour, hello, statements, line } = useYou();
  const { progress } = useGameView();
  const hat = useGame((s) => s.hat);
  const [pokes, setPokes] = useState(0);
  const landed = progress.total > 0 && progress.done >= progress.need;
  const mood = pokes || landed ? "cheer" : hour >= 22 || hour < 5 ? "sleep" : "happy";
  return (
    <section className="relative isolate mb-4 overflow-clip rounded-2xl bg-water lip-[var(--water-lip)]">
      <div className="relative isolate px-4 pt-3 pb-1.5">
        <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 -z-10 size-full" aria-hidden>
          <g className="drift" fill="var(--felt)"><circle cx="322" cy="34" r="16" /><circle cx="344" cy="28" r="20" /><circle cx="366" cy="36" r="14" /><rect x="308" y="34" width="72" height="16" rx="8" /></g>
          <ellipse cx="310" cy="212" rx="250" ry="52" fill="var(--steel)" />
          <ellipse cx="70" cy="216" rx="230" ry="46" fill="var(--slip)" />
        </svg>
        <h2 className="text-4xl wrap-break-word sm:text-5xl">{statements[0]}</h2>
        <div className="mt-1 flex items-end gap-3">
          <button type="button" aria-label="Poke Drip" onClick={() => { setPokes((n) => n + 1); buzz("tap"); }} className="shrink-0 rounded-2xl">
            <motion.span key={pokes} className="block" initial={pokes ? { scale: 0.8 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 8 }}>
              <Drip mood={mood} hat={hat} className="w-20 sm:w-24" />
            </motion.span>
          </button>
          <div className="relative mb-6 min-w-0 rounded-2xl bg-felt px-4 py-2 leading-snug" role="status">
            <span className="absolute -left-2 bottom-4 size-5 rotate-45 rounded-xs bg-felt" aria-hidden />
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={pokes} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className="relative">
                {pokes ? POKES[(pokes - 1) % POKES.length] : <><b>{hello}.</b> {line}</>}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Points, level and what Drip wears. */
export function LevelBar() {
  const { points, level } = useGameView();
  return (
  <section aria-label="Your level" className="flex items-center gap-4 panel px-5 py-3">
    <span className="figures grid size-13 shrink-0 place-items-center rounded-full border-4 border-chalk bg-steel text-3xl"><span className="sr-only">Level </span>{level.level}</span>
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap justify-between gap-x-3 leading-tight"><b>{level.title}</b><span className="text-chalk-dim">{points} points</span></p>
      <div className="mt-1.5 h-4 overflow-hidden rounded-full bg-felt-raised" role="meter" aria-label="Points towards the next level" aria-valuemin={0} aria-valuemax={level.size} aria-valuenow={level.into}>
        <motion.div className="h-full rounded-full bg-pop" initial={false} animate={{ width: `${(level.into / level.size) * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 18 }} />
      </div>
      <p className="mt-1 text-sm text-chalk-dim">{level.size - level.into} to level {level.level + 1}</p>
    </div>
    <Wardrobe />
  </section>
  );
}
