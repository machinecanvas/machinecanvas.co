"use client";

import { motion } from "motion/react";
import { RewardIcon } from "@/components/reward-icon";
import type { HatId } from "@/lib/points";
import type { RewardIconName } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Drip } from "./drip";

/** How far along the row the last stone sits, leaving room for the reward. */
const END = 78;

/** Drip hops one stone nearer the reward for every step they finish. */
export function Trail({ done, need, icon, hat }: { done: number; need: number; icon: RewardIconName; hat: HatId | null }) {
  const at = Math.min(done, need);
  const spot = (i: number) => `${need ? (i / need) * END : 0}%`;
  return (
    <div className="relative mx-7 h-28" aria-hidden>
      <div className="absolute inset-x-0 bottom-3 h-2 rounded-full bg-slip-shade" />
      <motion.div className="absolute bottom-3 left-0 h-2 rounded-full bg-steel" initial={false} animate={{ width: spot(at) }} />
      {Array.from({ length: need + 1 }, (_, i) => (
        <span key={i} style={{ left: spot(i) }} className={cn("absolute bottom-1 size-6 -translate-x-1/2 rounded-full border-4 border-slip transition-colors", i <= at ? "bg-steel" : "bg-slip-shade")} />
      ))}
      <motion.div className="absolute bottom-5 w-16" initial={false} animate={{ left: spot(at) }} transition={{ duration: 0.5, ease: "easeInOut" }}>
        <motion.div key={at} initial={{ y: 0 }} animate={{ y: [0, -26, 0] }} transition={{ duration: 0.5 }} className="-translate-x-1/2">
          <Drip mood={at >= need ? "cheer" : "happy"} hat={hat} className="w-16" />
        </motion.div>
      </motion.div>
      <span className={cn("absolute -right-6 bottom-0 grid size-16 place-items-center rounded-full border-4 border-chalk bg-pop text-chalk", need - at === 1 && "wiggle")}>
        <RewardIcon name={icon} className="size-8" />
      </span>
    </div>
  );
}
