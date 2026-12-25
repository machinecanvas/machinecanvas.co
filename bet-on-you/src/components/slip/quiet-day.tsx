"use client";

import { Drip } from "@/components/drip/drip";
import { addDays, formatDay } from "@/lib/dates";
import { scheduledLegs } from "@/lib/engine";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";

/** Shown when nothing is due: a rest day, or a first bet that starts tomorrow. */
export function QuietDay() {
  const goals = useGame((s) => s.goals);
  const hat = useGame((s) => s.hat);
  const { today, log } = useGameView();
  if (log?.legs.length) return null;

  const next = Array.from({ length: 8 }, (_, i) => addDays(today, i + 1)).find((d) => scheduledLegs(goals, d).length);
  const legs = next ? scheduledLegs(goals, next) : [];
  return (
    <section className="slip-paper torn">
      <div className="px-5 py-4 sm:px-7">
        <Drip mood={log ? "sleep" : "cheer"} hat={hat} className="float-right w-24" />
        <h1 className="text-5xl font-black sm:text-6xl">{log ? "Rest day" : "Bet's on"}</h1>
        <p className="mt-2 text-lg">{log ? "No legs today. Your streak is safe." : "You're all set. First legs below."}</p>
        {next && (
          <>
            <p className="perforated mt-5 pt-4 font-bold">Next up, {formatDay(next, { weekday: "long" })}</p>
            <ul className="mt-2 space-y-2 pb-2">
              {legs.map((l) => (
                <li key={l.legId} className="flex justify-between gap-4"><span>{l.title}</span><span className="shrink-0 text-slip-dim">{l.minutes} min</span></li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
