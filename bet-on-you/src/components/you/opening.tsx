"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldLines } from "@/components/slip/pull";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { useYou } from "./you-hero";

/** The first thing you see each day is you, already winning. */
export function Opening() {
  const path = usePathname();
  const openedOn = useGame((s) => s.openedOn);
  const { today, active } = useGameView();
  if (!today || !active.length || openedOn === today || path === "/setup") return null;
  return <Moment />;
}

function Moment() {
  const open = useGame((s) => s.open);
  const { hello, statements, line } = useYou();
  return (
    <DialogPrimitive.Root open onOpenChange={(o) => !o && open()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup className="fixed inset-0 z-50 overflow-y-auto bg-slip pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-slip-ink outline-none">
          <div className="relative isolate mx-auto flex min-h-full max-w-3xl flex-col justify-between gap-10 overflow-clip px-6 py-10 sm:justify-center">
            <FieldLines lines={9} strength={0.35} className="absolute inset-0 -z-10 size-full text-steel" />
            <p className="w-fit bg-slip pr-3 font-heading text-4xl font-extrabold">{hello}</p>
            <div>
              <DialogPrimitive.Title className="grid justify-items-start gap-4 font-heading leading-[0.86] font-black text-steel">
                {statements.map((s, i) => (
                  <motion.span
                    key={i}
                    initial={{ y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 160, damping: 18, delay: 0.15 + i * 0.15 }}
                    className={statements.length > 1 ? "bg-slip pr-3 text-[clamp(2.75rem,11vw,5rem)]" : "bg-slip pr-3 pb-2 text-[clamp(4rem,18vw,8rem)]"}
                  >
                    {s}
                  </motion.span>
                ))}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-4 w-fit bg-slip py-1 pr-3 text-xl">{line}</DialogPrimitive.Description>
            </div>
            <Button variant="paper" size="lg" className="w-full sm:w-auto sm:self-start" onClick={open}>Back myself today</Button>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
