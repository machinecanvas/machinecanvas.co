"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Choice } from "@/components/choice";
import { Drip } from "@/components/drip/drip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { changes, checkInDue, FEELS, reviewWeek, type Feel } from "@/lib/check-in";
import { EXCUSES } from "@/lib/kicks";
import { buzz } from "@/lib/native";
import { useGame } from "@/lib/store";
import type { Excuse } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";

/** Once a week: how it went, how it felt, and a plan that fits the answer. */
export function CheckInCard() {
  const { startDate, checkedInOn, days, checkIn } = useGame();
  const { active, rules, today } = useGameView();
  const [open, setOpen] = useState(false);
  const [feel, setFeel] = useState<Feel | "">("");
  const [excuse, setExcuse] = useState<Excuse | "">("");
  const [swap, setSwap] = useState(true);
  if (!active.length || !checkInDue(startDate, checkedInOn, today)) return null;

  const week = reviewWeek(days, active, rules, today);
  if (!week.days) return null;
  const swapId = swap && week.stuck ? week.stuck.legId : null;
  const next = feel ? changes(active, feel, swapId, today) : [];
  const share = week.done / week.total;
  const title = share >= 0.8 ? "What a week" : share >= 0.4 ? "A solid week" : "A tough week";

  return (
    <section className="rounded-xl bg-water lip-[var(--water-lip)] p-5" aria-labelledby="check-in">
      <h2 id="check-in" className="text-3xl">Weekly check-in</h2>
      <p className="mt-2 leading-snug">You did {week.done} of {week.total} steps in the last week. Is the plan still right for you?</p>
      <Button className="mt-4" onClick={() => setOpen(true)}>Check in</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto p-6">
          <div>
            <Drip mood={share >= 0.4 ? "cheer" : "happy"} className="float-right mr-6 w-18" />
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="mt-2 text-base text-chalk">{week.done} of {week.total} steps, and {week.landed} of {week.days} days landed.{share < 0.4 && " That's a sign to change the plan, not to give up."}</DialogDescription>
          </div>
          <div>
            <p className="mb-2 font-bold">How did the steps feel?</p>
            <Choice<string> label="How the steps felt" value={feel} onChange={(v) => setFeel(v as Feel)} options={FEELS} />
          </div>
          <div>
            <p className="mb-2 font-bold">What got in the way most?</p>
            <Choice<string> label="What got in the way" value={excuse} onChange={(v) => setExcuse(v as Excuse)} options={EXCUSES} />
          </div>
          {week.stuck && (
            <Label htmlFor="swap" className="flex items-start gap-3 text-base leading-snug">
              <input id="swap" type="checkbox" checked={swap} onChange={(e) => setSwap(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-slip" />
              <span>You never got to &quot;{week.stuck.title}&quot;. Swap it for something smaller?</span>
            </Label>
          )}
          {feel && (
            <div role="status">
              <h3 className="text-2xl">Your steps from today</h3>
              {next.length ? (
                <ul className="mt-1 divide-y">
                  {next.map(({ id, before, after }) => (
                    <li key={id} className="flex items-center justify-between gap-4 py-2 leading-tight">
                      <span className="wrap-break-word">{after.title}</span>
                      <span className="flex shrink-0 items-center gap-1.5 font-bold"><span className="font-normal text-chalk-dim">{before.minutes}</span><ArrowRight className="size-4" aria-label="now" />{after.minutes} min</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-1">{feel === "right" ? "Same again. Don't change what works." : "They're already as small as they go. Just do one."}</p>}
            </div>
          )}
          <Button size="lg" disabled={!feel} onClick={() => { if (!feel) return; checkIn(feel, swapId, excuse || null); buzz("win"); setOpen(false); }}>{next.length ? "Use these steps" : "Keep going"}</Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
