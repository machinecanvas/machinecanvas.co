"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { buzz } from "@/lib/native";
import { Drip } from "@/components/drip/drip";
import { RewardIcon } from "@/components/reward-icon";
import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/dates";
import { TIER_LABEL } from "@/lib/engine";
import { useGame } from "@/lib/store";
import type { Voucher } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";

export function PayoutList() {
  const { ready } = useGameView();
  const collected = useGame((s) => s.vouchers).filter((v) => v.claimedAt).sort((a, b) => b.claimedAt! - a.claimedAt!);

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        <AnimatePresence initial={false}>
          {[...ready].reverse().map((v) => <Ticket key={v.id} voucher={v} />)}
        </AnimatePresence>
      </ul>
      {!ready.length && (
        <div className="rounded-xl border border-dashed border-input p-8 text-center">
          <Drip className="mx-auto mb-3 w-24" />
          <h2 className="text-3xl">Nothing waiting</h2>
          <p className="mt-2 text-chalk-dim">Land today&apos;s legs and your next reward shows up here.</p>
        </div>
      )}
      {collected.length > 0 && (
        <section className="mt-10">
          <h2 className="text-3xl">Collected <span className="text-chalk-dim">{collected.length}</span></h2>
          <ul className="mt-3 divide-y">
            {collected.map((v) => (
              <li key={v.id} className="flex items-center gap-3 py-3">
                <RewardIcon name={v.icon} className="size-5 shrink-0 text-chalk-dim" />
                <span className="min-w-0 flex-1 leading-tight">{v.name}</span>
                <span className="text-right text-sm text-chalk-dim">{TIER_LABEL[v.tier]}<br />{formatDay(v.earnedOn)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Two halves of one ticket. Collecting tears the stub off. */
function Ticket({ voucher: v }: { voucher: Voucher }) {
  const collect = useGame((s) => s.collect);
  const [torn, setTorn] = useState(false);
  const weekly = v.tier === "weekly";
  const bg = weekly ? "bg-steel text-chalk" : "bg-slip text-slip-ink";
  return (
    <motion.li layout exit={{ opacity: 0, y: 24 }} className="flex">
      <motion.div animate={torn ? { x: -10, rotate: -3 } : {}} className={`min-w-0 flex-1 rounded-l-xl p-5 ${bg}`}>
        <RewardIcon name={v.icon} className="size-8" />
        <h2 className="mt-3 text-4xl font-black wrap-break-word">{v.name}</h2>
        <p className="mt-2 leading-tight">{TIER_LABEL[v.tier]}<br />{v.tier.startsWith("weekly") ? "Week of " : ""}{formatDay(v.earnedOn)}</p>
      </motion.div>
      <motion.div
        animate={torn ? { x: 40, rotate: 12, opacity: 0 } : {}}
        transition={{ duration: 0.4 }}
        onAnimationComplete={() => torn && collect(v.id)}
        className={`grid w-32 shrink-0 place-items-center rounded-r-xl border-l-3 border-dashed border-turf ${bg}`}
      >
        <Button variant="paper" onClick={() => { buzz("win"); setTorn(true); }} disabled={torn} aria-label={`Collect ${v.name}`}>
          Collect
        </Button>
      </motion.div>
    </motion.li>
  );
}
