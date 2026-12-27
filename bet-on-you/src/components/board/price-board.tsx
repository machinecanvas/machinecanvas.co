"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { FAVOURITE_AT, TOP_RUNG, type Odds, type Price } from "@/lib/odds";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";

/** The odds on each dream, on split-flap tiles that turn over when they move. */
export function PriceBoard() {
  return useGameView().odds.map((o) => <Board key={o.goal.id} odds={o} />);
}

function Board({ odds: { goal, price, last, opening, left } }: { odds: Odds }) {
  const move = price.rung - last.rung;
  return (
    <section className="panel p-5" aria-label={`Your odds: ${goal.title}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-2xl">{goal.title}</h2>
        <span className={cn("rounded-full px-3 py-1 font-bold", price.favourite ? "bg-steel" : "bg-felt-raised")}>{price.standing}</span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <Flaps price={price} />
        <p className="text-right leading-tight" role="status">
          {move === 0 ? (
            <span className="text-chalk-dim">Steady since yesterday</span>
          ) : move > 0 ? (
            <span className="text-hot"><TrendingUp className="mr-1 inline size-5" aria-hidden />Better<span className="block text-chalk-dim">from {last.label}</span></span>
          ) : (
            <span className="text-chalk"><TrendingDown className="mr-1 inline size-5" aria-hidden />Slipping<span className="block text-chalk-dim">from {last.label}</span></span>
          )}
        </p>
      </div>
      <div className="relative mt-5 h-4 rounded-full bg-felt-raised" aria-hidden>
        <span className="absolute inset-y-0 right-0 rounded-r-full bg-ice" style={{ left: `${FAVOURITE_AT * 100}%` }} />
        <motion.span className="absolute inset-y-0 left-0 rounded-full bg-steel" initial={false} animate={{ width: `${Math.max(5, (price.rung / TOP_RUNG) * 100)}%` }} />
        <span className="absolute -inset-y-1 w-1 rounded-full bg-chalk" style={{ left: `${FAVOURITE_AT * 100}%` }} />
      </div>
      <p className="mt-2 flex justify-between text-sm font-bold" aria-hidden><span>Outsider</span><span>Favourite</span></p>
      <p className="mt-3">You opened at <b>{opening.label}</b>. {left ? <><b>{left.toLocaleString("en-GB")}</b> {left === 1 ? "step" : "steps"} to go.</> : "Every step on the road is behind you."}</p>
      <p className="mt-1 text-sm text-chalk-dim">Do your steps and the odds get better. Miss days and they slip. It&apos;s a game score, not a forecast.</p>
    </section>
  );
}

export function Flaps({ price, small }: { price: Price; small?: boolean }) {
  return (
    <div className="flex shrink-0 gap-1" role="img" aria-label={`Odds ${price.label}`}>
      {[...price.label].map((ch, i) => <Flap key={i} char={ch} small={small} />)}
    </div>
  );
}

function Flap({ char, small }: { char: string; small?: boolean }) {
  return (
    <span className={cn("relative grid place-items-center overflow-hidden rounded-md bg-turf [perspective:300px]", small ? "h-12 w-8" : "h-20 w-12")}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={{ rotateX: 90 }}
          animate={{ rotateX: 0 }}
          exit={{ rotateX: -90 }}
          transition={{ duration: 0.22 }}
          className={cn("figures absolute text-hot", small ? "text-4xl" : "text-6xl")}
        >
          {char}
        </motion.span>
      </AnimatePresence>
      <span className="absolute inset-x-0 top-1/2 h-0.5 bg-felt" />
    </span>
  );
}
