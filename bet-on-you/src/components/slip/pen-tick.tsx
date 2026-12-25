"use client";

import { motion } from "motion/react";

/** The box on the slip, ticked by hand in bookie's-pen blue. */
export function PenTick({ done }: { done: boolean }) {
  return (
    <span className="relative size-8 shrink-0 rounded-sm border-2 border-slip-ink" aria-hidden>
      <svg viewBox="0 0 40 40" className="absolute -inset-1.5 overflow-visible">
        <motion.path
          d="M9 21c3 3 5 7 7 11 4-11 11-21 21-29"
          fill="none"
          stroke="var(--pen)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }}
          transition={{ pathLength: { duration: 0.28, ease: "easeOut" }, opacity: { duration: 0.05 } }}
        />
      </svg>
    </span>
  );
}
