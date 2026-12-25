"use client";

import { User } from "lucide-react";
import { motion } from "motion/react";
import { RewardIcon } from "@/components/reward-icon";
import type { RewardIconName } from "@/lib/types";
import { cn } from "@/lib/utils";

const SPRING = { type: "spring", stiffness: 260, damping: 20 } as const;

/** You and your reward as two poles. Every landed leg pulls them closer, until they snap. */
export function Pull({ done, need, icon }: { done: number; need: number; icon: RewardIconName }) {
  const pull = need ? Math.min(1, done / need) : 0;
  const inset = `calc((50% - 2.75rem) * ${pull})`;
  return (
    <div className="relative h-16" aria-hidden>
      <motion.div className="absolute inset-y-0" initial={false} animate={{ left: inset, right: inset }} transition={SPRING}>
        <FieldLines className="absolute inset-x-5 inset-y-0 h-full w-[calc(100%-2.5rem)]" strength={0.35 + pull * 0.65} />
        <Pole className="left-0 bg-felt text-slip-ink"><User className="size-6" /></Pole>
        <Pole className="right-0 bg-steel text-slip-ink"><RewardIcon name={icon} className="size-6" /></Pole>
      </motion.div>
    </div>
  );
}

function Pole({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={cn("absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full", className)}>{children}</span>;
}

/** Lines of force bowing out from one pole to the other. */
export function FieldLines({ className, strength = 1, lines = 5 }: { className?: string; strength?: number; lines?: number }) {
  const bows = Array.from({ length: lines }, (_, i) => ((i + 1) / lines) * 64);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("overflow-visible", className)} style={{ opacity: strength }} aria-hidden>
      {bows.flatMap((b) => [b, -b]).map((b) => (
        <path key={b} d={`M0 50C20 ${50 + b} 80 ${50 + b} 100 50`} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="field-line" />
      ))}
    </svg>
  );
}
