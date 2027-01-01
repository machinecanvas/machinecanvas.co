"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Confetti } from "@/components/drip/confetti";
import { Drip } from "@/components/drip/drip";
import { RewardIcon } from "@/components/reward-icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { play } from "@/lib/sound";
import { useGame } from "@/lib/store";

/** Big wins take the screen. Smaller ones slide in and leave by themselves. */
export function WinOverlay() {
  const win = useGame((s) => s.win);
  const dismiss = useGame((s) => s.dismissWin);
  const today = useGame((s) => s.today);
  const name = useGame((s) => s.settings.name);
  const hat = useGame((s) => s.hat);
  const router = useRouter();
  const big = win?.tier === "daily" || win?.tier === "weekly";

  useEffect(() => {
    if (!win || big) return;
    const t = setTimeout(dismiss, 5000);
    return () => clearTimeout(t);
  }, [win, big, dismiss]);

  useEffect(() => { if (big) play("fanfare"); }, [big]);

  return (
    <>
      <Dialog open={big} onOpenChange={(open) => !open && dismiss()}>
        <DialogContent showCloseButton={false} className="overflow-visible bg-transparent p-0 ring-0 sm:max-w-md">
          {win && big && (
            <>
              <Confetti />
              <div className="slip-paper torn relative">
                <div className="px-7 py-8 text-center">
                  <Drip mood="cheer" hat={hat} className="mx-auto mb-3 w-32" />
                  <DialogTitle className="text-7xl text-steel">{win.tier === "weekly" ? "The week's in!" : "Winner!"}</DialogTitle>
                  <DialogDescription className="mt-3 text-lg text-slip-ink">
                    {win.tier === "weekly" ? `${name ? `${name}, your` : "Your"} accumulator landed. You earned:` : `${name ? `${name}, ` : ""}${win.earnedOn === today ? (name ? "today" : "Today") : name ? "yesterday" : "Yesterday"}'s bet landed. You earned:`}
                  </DialogDescription>
                  <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }} className="perforated mt-6 pt-6">
                    <RewardIcon name={win.icon} className="mx-auto size-16" />
                    <p className="mt-3 font-heading text-4xl leading-none font-black wrap-break-word">{win.name}</p>
                  </motion.div>
                  <div className="mt-8 grid gap-2">
                    <Button variant="paper" size="lg" onClick={() => { dismiss(); router.push("/payouts"); }}>See my wins</Button>
                    <Button variant="ghost" className="hover:bg-slip-shade hover:text-slip-ink dark:hover:bg-slip-shade" onClick={dismiss}>Save it for later</Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AnimatePresence>
        {win && !big && (
          <motion.button
            type="button"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            onClick={dismiss}
            className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-pop lip-[var(--pop-lip)] p-4 text-left text-chalk lg:bottom-6"
          >
            <RewardIcon name={win.icon} className="size-7 shrink-0" />
            <span role="status" className="leading-tight"><b className="block">{win.name} unlocked</b>{win.tier === "cashout" ? "Finish today's steps to upgrade it." : "Keep going for the full week."}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
