"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useGameView } from "@/lib/use-game-view";

/** Your price, on split-flap tiles that turn over when it moves. */
export function PriceBoard() {
  const { price, yesterdayPrice, active } = useGameView();
  const move = price.rung - yesterdayPrice.rung;
  return (
    <section className="rounded-xl bg-felt p-5" aria-label="Your price">
      <h2 className="text-2xl">{active.length === 1 ? active[0].title : "You to land your goals"}</h2>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="flex gap-1" role="img" aria-label={`Price ${price.label}`}>
          {[...price.label].map((ch, i) => <Flap key={i} char={ch} />)}
        </div>
        <p className="text-right leading-tight" role="status">
          {move === 0 ? (
            <span className="text-chalk-dim">Steady since yesterday</span>
          ) : move > 0 ? (
            <span className="text-steel"><TrendingUp className="mr-1 inline size-5" aria-hidden />Shortening<span className="block text-chalk-dim">from {yesterdayPrice.label}</span></span>
          ) : (
            <span className="text-chalk"><TrendingDown className="mr-1 inline size-5" aria-hidden />Drifting<span className="block text-chalk-dim">from {yesterdayPrice.label}</span></span>
          )}
        </p>
      </div>
      <p className="mt-4 text-sm text-chalk-dim">Shorter is better. It moves with your form, and it&apos;s a game score, not a forecast.</p>
    </section>
  );
}

function Flap({ char }: { char: string }) {
  return (
    <span className="relative grid h-20 w-12 place-items-center overflow-hidden rounded-md bg-turf [perspective:300px]">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={{ rotateX: 90 }}
          animate={{ rotateX: 0 }}
          exit={{ rotateX: -90 }}
          transition={{ duration: 0.22 }}
          className="figures absolute text-6xl text-hot"
        >
          {char}
        </motion.span>
      </AnimatePresence>
      <span className="absolute inset-x-0 top-1/2 h-0.5 bg-felt" />
    </span>
  );
}
