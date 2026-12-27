"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Confetti } from "@/components/drip/confetti";
import { Trail } from "@/components/drip/trail";
import { RewardIcon } from "@/components/reward-icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDay, formatTime } from "@/lib/dates";
import { buzz } from "@/lib/native";
import { POINTS } from "@/lib/points";
import { useGame } from "@/lib/store";
import type { DayLeg } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";
import { PenTick } from "./pen-tick";
import { Stamp } from "./stamp";

/** Today's bet. Every leg is a tap; everything else reacts to it. */
export function DaySlip() {
  const { today, log, progress: p, active, rewards, odds } = useGameView();
  const { toggleLeg, placeSlip } = useGame.getState();
  const hat = useGame((s) => s.hat);
  /** The step just finished, for its little burst. */
  const [burst, setBurst] = useState<string | null>(null);
  if (!log?.legs.length) return null;

  const landed = p.done >= p.need;
  const next = log.legs.find((l) => !l.doneAt);
  const goalName = new Map(active.map((g) => [g.id, g.title]));

  const tick = (leg: DayLeg) => {
    buzz(leg.doneAt ? "tap" : "win");
    setBurst(leg.doneAt ? null : leg.legId);
    toggleLeg(today, leg.legId);
  };

  return (
    <section aria-label="Today's slip" className="relative">
      <div className="slip-paper torn">
        <div className="px-5 pt-3 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-4xl font-black whitespace-nowrap min-[390px]:text-5xl sm:text-6xl">Today&apos;s bet</h1>
            <p className="pt-1 text-right leading-tight font-bold">
              {formatDay(today)}
              <span className="block font-normal text-slip-dim">{log.placedAt ? `Placed ${formatTime(log.placedAt)}` : "Not placed yet"}</span>
            </p>
          </div>
          {active.length === 1 && <p className="mt-1 text-lg">{active[0].title}</p>}
        </div>

        <ul className="mt-3">
          {log.legs.map((leg) => {
            const isNext = leg === next;
            return (
              <li key={leg.legId} className="perforated relative">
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
                  <span className="shrink-0 text-right">
                    <span className={cn("figures block rounded-full px-2.5 py-1 text-xl", leg.doneAt ? "bg-slip-shade text-slip-dim" : "bg-steel text-chalk")}>+{POINTS.step}</span>
                    <span className="mt-1 block text-sm text-slip-dim">{leg.minutes} min</span>
                  </span>
                </button>
                {isNext && (
                  <Link href="/live" className="mb-4 ml-19 inline-flex h-11 items-center gap-2 rounded-full bg-slip-shade px-4 font-bold sm:ml-21">
                    <span className="live-dot size-2.5 rounded-full bg-steel" aria-hidden />Go live on this
                  </Link>
                )}
                {burst === leg.legId && (
                  <span className="pointer-events-none absolute top-8 left-9 z-10 sm:left-11" aria-hidden>
                    <Confetti pieces={14} reach={70} fall={24} />
                    <motion.span initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -46, opacity: [1, 1, 0], scale: 1.2 }} transition={{ duration: 1 }} className="figures absolute -left-5 text-4xl text-steel">+{POINTS.step}</motion.span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="perforated px-5 pt-4 pb-3 sm:px-7">
          <Trail done={p.done} need={p.need} icon={rewards.daily.icon} hat={hat} />
          <div className="mt-4"><Track done={p.done} total={p.total} need={p.need} cashoutNeed={rewards.cashout.name ? p.cashoutNeed : null} /></div>
          <dl className="mt-4 grid grid-cols-[auto_auto_1fr] gap-x-6">
            <Total label="Stake">{p.minutes} min</Total>
            {odds.length === 1 ? <Total label="Your odds">{odds[0].price.label}</Total> : <span />}
            <Total label="Returns" className="text-right">{rewards.daily.name}</Total>
          </dl>
          <div className="mt-4 empty:hidden">
            {landed ? (
              <Link href="/payouts" className={cn(buttonVariants({ variant: "paper", size: "lg" }), "w-full")}>
                See my wins
              </Link>
            ) : !log.placedAt && (
              <Button variant="paper" size="lg" onClick={placeSlip} className="w-full">Place today&apos;s bet</Button>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {landed && <Stamp key="landed" className="absolute top-2 right-4 text-4xl">Landed</Stamp>}
      </AnimatePresence>
      <p className="sr-only" role="status">
        {landed ? `Day landed. ${rewards.daily.name} is yours.` : p.oneAway ? "One leg away." : `${p.done} of ${p.total} legs landed.`}
      </p>

      {p.oneAway && (
        <motion.div initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-4 flex items-center gap-3 rounded-xl bg-pop lip-[var(--pop-lip)] px-4 py-3 text-chalk">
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
          <div className="h-4 overflow-hidden rounded-full bg-slip-shade">
            <motion.div className="h-full origin-left bg-steel" initial={false} animate={{ scaleX: i < done ? 1 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 26 }} />
          </div>
          <p className="mt-1 h-5 text-right text-sm font-bold whitespace-nowrap">
            {i + 1 === need ? "Pays out" : i + 1 === cashoutNeed ? "Cash-out" : ""}
          </p>
        </div>
      ))}
    </div>
  );
}
