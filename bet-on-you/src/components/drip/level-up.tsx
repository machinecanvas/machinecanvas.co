"use client";

import { motion } from "motion/react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { HATS } from "@/lib/points";
import { play } from "@/lib/sound";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { Confetti } from "./confetti";
import { Drip } from "./drip";

/** Waits its turn behind the day's opening and any reward just won. */
export function LevelUp() {
  const { today, level, active } = useGameView();
  const seen = useGame((s) => s.levelSeen);
  const win = useGame((s) => s.win);
  const openedOn = useGame((s) => s.openedOn);
  const { seeLevel, wear } = useGame.getState();
  const open = !!today && active.length > 0 && level.level > seen && !win && openedOn === today;
  // The newest one they haven't been shown, even after jumping two levels at once.
  const hat = HATS.findLast((h) => h.level <= level.level && h.level > seen);

  useEffect(() => { if (open) play("fanfare"); }, [open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && seeLevel()}>
      <DialogContent showCloseButton={false} className="overflow-visible rounded-2xl border-4 border-chalk bg-water p-6 text-center text-chalk ring-0 sm:max-w-md">
        {open && <Confetti />}
        <div className="relative">
          <motion.div initial={{ scale: 0.3, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 240, damping: 11 }}>
            <Drip mood="cheer" hat={hat?.id} className="mx-auto w-40" />
          </motion.div>
          <DialogTitle className="mt-4 text-6xl">Level {level.level}!</DialogTitle>
          <DialogDescription className="mt-2 text-xl text-chalk">
            You&apos;re {/^[AEIOU]/.test(level.title) ? "an" : "a"} <b>{level.title}</b> now.{hat && <> You won the <b>{hat.name.toLowerCase()}</b> for Drip.</>}
          </DialogDescription>
          <div className="mt-6 grid gap-3">
            {hat ? (
              <>
                <Button size="lg" onClick={() => { wear(hat.id); seeLevel(); }}>Put it on</Button>
                <Button variant="ghost" className="hover:bg-ice" onClick={seeLevel}>Keep it for later</Button>
              </>
            ) : <Button size="lg" onClick={seeLevel}>Keep going</Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
