"use client";

import { motion } from "motion/react";
import type { RitualStage } from "@/lib/ritual";

const KETTLE = "M92 92 H228 L250 236 Q252 252 236 252 H84 Q68 252 70 236 Z";

/** Steam as flat discs: left %, width %, delay in seconds. */
const PUFFS = [[4, 9, 0], [14, 13, 1.3], [70, 10, 0.6], [82, 8, 2], [2, 7, 2.6], [76, 12, 3.2]] as const;

/** Your words in the water, in the steam, then in the ice. */
export function Scene({ stage, words: said, frozen }: { stage: RitualStage | "intention"; words: string; frozen: number }) {
  if (stage === "intention" || stage === "speak" || stage === "steam") {
    const words = stage === "intention" ? "" : said;
    return (
      <div className="relative mx-auto aspect-[320/270] w-full max-w-sm" aria-hidden>
        <svg viewBox="0 0 320 270" className="absolute inset-0 size-full">
          <clipPath id="kettle"><path d={KETTLE} /></clipPath>
          <path d="M232 112 Q300 112 292 176 Q288 212 246 212" fill="none" stroke="var(--felt)" strokeWidth="14" strokeLinecap="round" />
          <path d="M84 146 L34 112 L46 98 L92 118 Z" fill="var(--felt)" />
          <path d={KETTLE} fill="var(--felt)" />
          {stage !== "intention" && <g clipPath="url(#kettle)"><motion.rect x="60" width="200" height="160" fill="var(--water)" initial={{ y: 252 }} animate={{ y: 122 }} transition={{ duration: 1.6, ease: "easeOut" }} /></g>}
          <rect x="104" y="80" width="112" height="14" rx="7" fill="var(--steel)" />
          <circle cx="160" cy="70" r="10" fill="var(--steel)" />
        </svg>
        <motion.p initial={stage === "speak" ? { y: "-120%", opacity: 0 } : false} animate={stage === "speak" ? { y: 0, opacity: 1 } : undefined} transition={{ duration: 1.4, delay: 0.8, ease: "easeOut" }} className={`absolute inset-x-[29%] top-[47%] bottom-[8%] grid place-items-center text-center font-heading leading-none font-black text-chalk wrap-break-word ${words.length > 60 ? "text-base" : words.length > 40 ? "text-xl" : "text-2xl"} ${stage === "steam" ? "opacity-0" : ""}`}>{words}</motion.p>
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
            <motion.p
              className={`absolute inset-x-4 bottom-[84%] text-center font-heading leading-none font-black text-steel wrap-break-word ${words.length > 40 ? "text-2xl" : "text-4xl"}`}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: [40, 0, -10, -50], opacity: [0, 1, 1, 0] }}
              transition={{ duration: 6, times: [0, 0.25, 0.75, 1], repeat: Infinity, ease: "easeOut" }}
            >
              {words}
            </motion.p>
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
        className="relative grid size-56 place-items-center overflow-hidden rounded-[2rem] border-8 border-felt bg-water p-5 text-center"
      >
        <span className="absolute inset-x-0 bottom-0 bg-ice transition-[height] duration-1000" style={{ height: `${solid * 100}%` }} />
        {solid === 1 && <span className="absolute top-4 left-4 h-12 w-3 rotate-12 rounded-full bg-felt" />}
        <span className={`relative font-heading leading-none font-black text-chalk wrap-break-word ${words.length > 40 ? "text-2xl" : "text-4xl"}`}>{words}</span>
      </motion.div>
    </div>
  );
}
