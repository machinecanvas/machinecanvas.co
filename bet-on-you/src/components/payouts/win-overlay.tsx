"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { RewardIcon } from "@/components/reward-icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useGame } from "@/lib/store";

/** Big wins take the screen. Smaller ones slide in and leave by themselves. */
export function WinOverlay() {
  const win = useGame((s) => s.win);
  const dismiss = useGame((s) => s.dismissWin);
  const today = useGame((s) => s.today);
  const name = useGame((s) => s.settings.name);
  const router = useRouter();
  const big = win?.tier === "daily" || win?.tier === "weekly";

  useEffect(() => {
    if (!win || big) return;
    const t = setTimeout(dismiss, 5000);
    return () => clearTimeout(t);
  }, [win, big, dismiss]);

  return (
    <>
      <Dialog open={big} onOpenChange={(open) => !open && dismiss()}>
        <DialogContent showCloseButton={false} className="overflow-visible bg-transparent p-0 ring-0 sm:max-w-md">
          {win && big && (
            <>
              <Scraps />
              <div className="slip-paper torn relative">
                <div className="px-7 py-8 text-center">
                  <DialogTitle className="text-7xl font-black">{win.tier === "weekly" ? "The week's in!" : "Winner!"}</DialogTitle>
                  <DialogDescription className="mt-3 text-lg text-slip-ink">
                    {win.tier === "weekly" ? `${name ? `${name}, your` : "Your"} accumulator landed. You earned:` : `${name ? `${name}, ` : ""}${win.earnedOn === today ? (name ? "today" : "Today") : name ? "yesterday" : "Yesterday"}'s bet landed. You earned:`}
                  </DialogDescription>
                  <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }} className="perforated mt-6 pt-6">
                    <RewardIcon name={win.icon} className="mx-auto size-16" />
                    <p className="mt-3 font-heading text-4xl leading-none font-black wrap-break-word">{win.name}</p>
                  </motion.div>
                  <div className="mt-8 grid gap-2">
                    <Button variant="paper" size="lg" onClick={() => { dismiss(); router.push("/payouts"); }}>Go to payouts</Button>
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
            className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-steel p-4 text-left text-chalk lg:bottom-6"
          >
            <RewardIcon name={win.icon} className="size-7 shrink-0" />
            <span role="status" className="leading-tight"><b className="block">{win.name} unlocked</b>{win.tier === "cashout" ? "Finish the slip to upgrade it." : "Keep going for the full week."}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

const COLOURS = ["bg-slip", "bg-steel", "bg-hot"];

/** Torn betting slips, thrown in the air. Fixed spread, so no two renders disagree. */
function Scraps() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2;
        const reach = 180 + ((i * 47) % 140);
        return (
          <motion.span
            key={i}
            className={`absolute top-1/2 left-1/2 h-4 w-2.5 ${COLOURS[i % COLOURS.length]}`}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(angle) * reach, y: [0, Math.sin(angle) * reach - 80, Math.sin(angle) * reach + 320], rotate: (i % 2 ? 1 : -1) * 500, opacity: [1, 1, 0] }}
            transition={{ duration: 1.8, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}
