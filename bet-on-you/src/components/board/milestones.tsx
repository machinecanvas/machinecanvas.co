"use client";

import { diffDays } from "@/lib/dates";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";

/** Each goal's first four weeks, with the current one marked. */
export function Milestones() {
  const { active, today } = useGameView();
  return active.map((g) => {
    const week = Math.floor(diffDays(g.startsOn, today) / 7);
    return (
      <section key={g.id} className="rounded-xl bg-felt p-5">
        <h2 className="text-3xl">{g.title}</h2>
        <ol className="mt-4 grid gap-2 sm:grid-cols-4">
          {g.milestones.map((m, i) => (
            <li key={m} aria-current={i === week ? "step" : undefined} className={cn("rounded-lg p-3 leading-tight", i === week ? "bg-slip text-slip-ink" : i < week ? "bg-felt-raised" : "border border-input")}>
              <span className="figures block text-2xl">Week {i + 1}</span>
              {m}
            </li>
          ))}
        </ol>
        {week >= g.milestones.length && <p className="mt-3 text-chalk-dim">First four weeks done. Keep going, or place a tougher bet.</p>}
      </section>
    );
  });
}
