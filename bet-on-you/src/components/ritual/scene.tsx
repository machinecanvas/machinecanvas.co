"use client";

import { motion } from "motion/react";
import { Drip, Face } from "@/components/drip/drip";
import type { RitualStage } from "@/lib/ritual";

const KETTLE = "M92 92 H228 L250 236 Q252 252 236 252 H84 Q68 252 70 236 Z";

/** Steam as flat discs: left %, width %, delay in seconds. */
const PUFFS = [[4, 9, 0], [14, 13, 1.3], [70, 10, 0.6], [82, 8, 2], [2, 7, 2.6], [76, 12, 3.2]] as const;

/** Your words in the water, in the steam, then in the ice. */
export function Scene({ stage, words: said, frozen }: { stage: RitualStage | "intention"; words: string; frozen: number }) {
  if (stage === "intention" || stage === "speak" || stage === "steam") {
    const words = stage === "intention" ? "" : said;
    return (
      <div className={`relative mx-auto w-full max-w-sm ${stage === "intention" ? "aspect-[320/270]" : "aspect-[320/350]"}`} aria-hidden>
        <svg viewBox="0 0 320 270" className="absolute inset-x-0 bottom-0 w-full overflow-visible">
          <clipPath id="kettle"><path d={KETTLE} /></clipPath>
          <path d="M232 112 Q300 112 292 176 Q288 212 246 212" fill="none" stroke="var(--felt)" strokeWidth="14" strokeLinecap="round" />
          <path d="M84 146 L34 112 L46 98 L92 118 Z" fill="var(--felt)" />
          <path d={KETTLE} fill="var(--felt)" />
          {stage !== "intention" && <g clipPath="url(#kettle)"><motion.rect x="60" width="200" height="160" fill="var(--water)" initial={{ y: 252 }} animate={{ y: 122 }} transition={{ duration: 1.6, ease: "easeOut" }} /></g>}
          <rect x="104" y="80" width="112" height="14" rx="7" fill="var(--steel)" />
          <circle cx="160" cy="70" r="10" fill="var(--steel)" />
          <g transform={stage === "intention" ? "translate(88 82)" : "translate(118 52) scale(0.7)"}><Face mood={stage === "steam" ? "cheer" : stage === "speak" ? "wow" : "happy"} /></g>
        </svg>
        {stage === "speak" && (
          <motion.div className="absolute top-[15%] left-[39%] w-[22%]" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.3 }}><Drip mood="cheer" /></motion.div>
        )}
        <motion.p initial={stage === "speak" ? { y: "-120%", opacity: 0 } : false} animate={stage === "speak" ? { y: 0, opacity: 1 } : undefined} transition={{ duration: 1.4, delay: 0.8, ease: "easeOut" }} className={`absolute inset-x-[29%] top-[66%] bottom-[7%] grid place-items-center text-center font-heading leading-none font-black text-chalk wrap-break-word ${words.length > 60 ? "text-base" : words.length > 40 ? "text-xl" : "text-2xl"} ${stage === "steam" ? "opacity-0" : ""}`}>{words}</motion.p>
        {stage === "steam" && (
          <>
            {PUFFS.map(([left, size, delay]) => (
              <motion.span
                key={delay}
                className="absolute bottom-[62%] aspect-square rounded-full bg-ice"
                style={{ left: `${left}%`, width: `${size}%` }}
                initial={{ y: 20, opacity: 0, scale: 0.4 }}
                animate={{ y: [20, -40, -120], opacity: [0, 0.9, 0], scale: [0.4, 1, 1.5] }}
                transition={{ duration: 4, delay, repeat: Infinity, ease: "easeOut" }}
              />
            ))}
            <motion.div className="absolute inset-x-[4%] top-0" initial={{ y: 90, scale: 0.5, opacity: 0 }} animate={{ y: [90, 0, -8, 0], scale: 1, opacity: 1 }} transition={{ duration: 3, times: [0, 0.4, 0.7, 1], ease: "easeOut" }}>
              <svg viewBox="0 0 300 130" className="w-full overflow-visible">
                <g fill="var(--felt)"><circle cx="48" cy="80" r="42" /><circle cx="110" cy="52" r="46" /><circle cx="186" cy="50" r="50" /><circle cx="250" cy="80" r="44" /><rect x="30" y="66" width="240" height="60" rx="30" /></g>
                <g transform="translate(102 -30) scale(0.8)"><Face mood="cheer" /></g>
              </svg>
              <p className={`absolute inset-x-[12%] top-[47%] bottom-[5%] grid place-items-center text-center font-heading leading-none text-chalk wrap-break-word ${words.length > 60 ? "text-lg" : words.length > 40 ? "text-xl" : "text-3xl"}`}>{words}</p>
            </motion.div>
          </>
        )}
      </div>
    );
  }

  const words = said;
  const solid = stage === "cube" || stage === "done" ? 1 : stage === "freezing" ? frozen : 0;
  return (
    <div className="mx-auto grid aspect-[320/270] w-full max-w-sm place-items-center" aria-hidden>
      <motion.div
        initial={{ scale: 0.85, rotate: 0 }}
        animate={{ scale: 1, rotate: solid === 1 ? -4 : 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 14 }}
        className="relative grid size-60 grid-rows-[auto_1fr] place-items-center overflow-hidden rounded-[2.500rem] border-8 border-felt bg-water p-4 text-center"
      >
        <span className="absolute inset-x-0 bottom-0 bg-ice transition-[height] duration-1000" style={{ height: `${solid * 100}%` }} />
        {solid === 1 && <span className="absolute top-4 left-4 h-12 w-3 rotate-12 rounded-full bg-felt" />}
        <svg viewBox="22 66 76 46" className="relative w-32"><Face mood={solid === 1 ? "cheer" : stage === "freezing" ? "sleep" : "happy"} /></svg>
        <span className={`relative font-heading leading-none font-black text-chalk wrap-break-word ${words.length > 60 ? "text-xl" : words.length > 40 ? "text-2xl" : "text-4xl"}`}>{words}</span>
      </motion.div>
    </div>
  );
}
