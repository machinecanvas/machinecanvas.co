"use client";

import { motion } from "motion/react";

/** A fat button that fills in with a bounce. */
export function PenTick({ done }: { done: boolean }) {
  return (
    <motion.span
      className={`grid size-10 shrink-0 place-items-center rounded-xl border-3 transition-colors ${done ? "border-steel bg-steel" : "border-slip-ink bg-slip-shade"}`}
      initial={false}
      animate={{ scale: done ? [1, 1.35, 1] : 1 }}
      transition={{ duration: 0.35 }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-7">
        <motion.path d="M5 13l5 5L19.500 7" fill="none" stroke="#0b3324" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }} transition={{ duration: 0.25 }} />
      </svg>
    </motion.span>
  );
}
