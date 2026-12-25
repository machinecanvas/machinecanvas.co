"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDays } from "@/lib/dates";
import { dayProgress, dayStatus } from "@/lib/engine";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { Flame } from "@/components/flame";

/** First look of the day: how yesterday settled, with room to tick what was forgotten. */
export function MorningLine() {
  const { days, morningSeen, rules, seeMorning, toggleLeg } = useGame();
  const { today, streak } = useGameView();
  const date = addDays(today, -1);
  const log = days[date];
  if (morningSeen === today || !log) return null;

  const p = dayProgress(log, rules);
  const status = dayStatus(log, rules, date, today);
  const open = log.legs.filter((l) => !l.doneAt);
  const held = streak > 0 ? ` Your ${streak}-day streak holds.` : "";
  const [title, body] = {
    won: ["Yesterday landed", `All paid. You're on ${streak} in a row.`],
    part: ["So close yesterday", `${p.done} of ${p.total} legs in.${held}`],
    miss: [p.need - p.done === 1 ? "One leg short yesterday" : "Yesterday got away", "It happens. The price only cares what you do next."],
    rest: ["Rested up", `Yesterday was a rest day.${held}`],
    open: ["", ""],
    upcoming: ["", ""],
  }[status];

  return (
    <section className="relative mb-6 rounded-xl bg-felt p-5 pr-14">
      <Button variant="ghost" size="icon" className="absolute top-2 right-2" onClick={seeMorning} aria-label="Dismiss"><X /></Button>
      <div className="flex items-start gap-4">
        <Flame streak={streak} className="size-10 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-3xl">{title}</h2>
          <p className="mt-1 text-chalk-dim">{body}</p>
          {status !== "won" && open.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer font-bold text-slip underline underline-offset-4">Did one and forgot to tick it?</summary>
              <ul className="mt-3 space-y-2">
                {open.map((l) => (
                  <li key={l.legId} className="flex items-center justify-between gap-3">
                    <span>{l.title}</span>
                    <Button variant="outline" onClick={() => toggleLeg(date, l.legId)}>I did it</Button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
