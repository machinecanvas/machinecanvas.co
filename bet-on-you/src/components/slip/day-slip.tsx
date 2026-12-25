"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { RewardIcon } from "@/components/reward-icon";
import { Button } from "@/components/ui/button";
import { formatDay, formatTime } from "@/lib/dates";
import { buzz } from "@/lib/native";
import { useGame } from "@/lib/store";
import type { DayLeg } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";
import { PenTick } from "./pen-tick";
import { Pull } from "./pull";
import { Stamp } from "./stamp";

/** Today's bet. Every leg is a tap; everything else reacts to it. */
export function DaySlip() {
  const { today, log, progress: p, active, rewards, price } = useGameView();
  const { toggleLeg, placeSlip } = useGame.getState();
  if (!log?.legs.length) return null;

  const landed = p.done >= p.need;
  const next = log.legs.find((l) => !l.doneAt);
  const goalName = new Map(active.map((g) => [g.id, g.title]));

  const tick = (leg: DayLeg) => {
    buzz(leg.doneAt ? "tap" : "win");
    toggleLeg(today, leg.legId);
  };

  return (
    <section aria-label="Today's slip" className="relative">
      <div className="slip-paper torn">
        <div className="px-5 pt-3 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-5xl font-black sm:text-6xl">Today&apos;s bet</h1>
            <p className="pt-1 text-right leading-tight font-bold">
              {formatDay(today)}
              <span className="block font-normal text-slip-dim">{log.placedAt ? `Placed ${formatTime(log.placedAt)}` : "Not placed yet"}</span>
            </p>
          </div>
          {active.length === 1 && <p className="mt-1 text-lg">{active[0].title}</p>}
        </div>

        <div className="px-5 pt-4 sm:px-7"><Pull done={p.done} need={p.need} icon={rewards.daily.icon} /></div>
        <ul className="mt-4">
          {log.legs.map((leg) => {
            const isNext = leg === next;
            return (
              <li key={leg.legId} className="perforated">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!!leg.doneAt}
                  onClick={() => tick(leg)}
                  className={cn("flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-slip-shade sm:px-7", isNext && p.oneAway && "one-away")}
                >
                  <PenTick done={!!leg.doneAt} />
                  <span className="min-w-0 flex-1 pt-0.5">
                    <span className={cn("block text-lg leading-tight font-bold", leg.doneAt && "text-slip-dim")}>{leg.title}</span>
                    {active.length > 1 && <span className="block text-slip-dim">{goalName.get(leg.goalId)}</span>}
                    {isNext && <span className="mt-1 block leading-snug">{leg.tip}</span>}
                  </span>
                  <span className="shrink-0 pt-1 text-slip-dim">{leg.minutes} min</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="perforated px-5 pt-4 pb-3 sm:px-7">
          <Track done={p.done} total={p.total} need={p.need} cashoutNeed={rewards.cashout.name ? p.cashoutNeed : null} />
          <dl className="mt-4 grid grid-cols-[auto_auto_1fr] gap-x-6">
            <Total label="Stake">{p.minutes} min</Total>
            <Total label="Price">{price.label}</Total>
            <Total label="Returns" className="text-right">{rewards.daily.name}</Total>
          </dl>
          <div className="mt-4">
            {landed ? (
              <Link href="/payouts" className="flex h-14 items-center justify-center rounded-lg bg-steel font-heading text-2xl font-extrabold text-chalk hover:brightness-95">
                Go to payouts
              </Link>
            ) : log.placedAt ? (
              <Link href="/live" className="flex h-14 items-center justify-center gap-3 rounded-lg bg-steel font-heading text-2xl font-extrabold text-chalk hover:brightness-95">
                <span className="live-dot size-3 rounded-full bg-pen" /> Go live on the next leg
              </Link>
            ) : (
              <Button variant="paper" size="lg" onClick={placeSlip} className="w-full">Place today&apos;s bet</Button>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {landed && <Stamp key="landed" className="absolute top-20 right-6 text-4xl">Landed</Stamp>}
      </AnimatePresence>
      <p className="sr-only" role="status">
        {landed ? `Day landed. ${rewards.daily.name} is yours.` : p.oneAway ? "One leg away." : `${p.done} of ${p.total} legs landed.`}
      </p>

      {p.oneAway && (
        <motion.div initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-3 flex items-center gap-3 rounded-lg bg-steel px-4 py-3 text-chalk">
          <RewardIcon name={rewards.daily.icon} className="size-7 shrink-0" />
          <p className="font-heading text-2xl leading-none font-extrabold">One leg from: {rewards.daily.name}</p>
        </motion.div>
      )}
    </section>
  );
}

function Total({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-sm text-slip-dim">{label}</dt>
      <dd className="figures text-2xl leading-none wrap-break-word sm:text-3xl">{children}</dd>
    </div>
  );
}

/** One block per leg, with the two payout marks printed under the blocks that trigger them. */
function Track({ done, total, need, cashoutNeed }: { done: number; total: number; need: number; cashoutNeed: number | null }) {
  return (
    <div className="flex gap-1.5" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className="min-w-0 flex-1">
          <div className="h-3 overflow-hidden rounded-xs bg-slip-ink/20">
            <motion.div className="h-full origin-left bg-slip-ink" initial={false} animate={{ scaleX: i < done ? 1 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }} />
          </div>
          <p className="mt-1 h-5 text-right text-sm font-bold whitespace-nowrap">
            {i + 1 === need ? "Pays out" : i + 1 === cashoutNeed ? "Cash-out" : ""}
          </p>
        </div>
      ))}
    </div>
  );
}
