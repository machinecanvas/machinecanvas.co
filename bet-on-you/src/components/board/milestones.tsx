"use client";

import { FinishGoal } from "@/components/goal/finish-goal";
import { Road } from "./road";
import { diffDays } from "@/lib/dates";
import { useGameView } from "@/lib/use-game-view";
import { Label } from "@/components/ui/label";
import { useGame } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Each goal's first four weeks, with the current one marked. */
export function Milestones() {
  const { active, today } = useGameView();
  const toggleNeed = useGame((s) => s.toggleNeed);
  return active.map((g) => {
    const week = Math.floor(diffDays(g.startsOn, today) / 7);
    return (
      <section key={g.id} className="panel p-5">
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
        {!!g.needs?.length && (
          <>
            <h3 className="mt-7 mb-2 text-2xl">What it takes</h3>
            <ul className="grid">
              {g.needs.map((n, i) => (
                <li key={i}>
                  <Label className="flex min-h-11 items-center gap-3 py-1.5 text-base leading-tight font-normal"><input type="checkbox" checked={n.got} onChange={() => toggleNeed(g.id, i)} className="size-6 shrink-0 accent-slip" /><span className={cn(n.got && "text-chalk-dim line-through")}>{n.text}</span></Label>
                </li>
              ))}
            </ul>
          </>
        )}
        {!!g.road?.length && g.months && (
          <>
            <h3 className="mt-7 mb-4 text-2xl">The road to it</h3>
            <Road road={g.road} dream={g.title} months={g.months} daysIn={Math.max(0, diffDays(g.startsOn, today))} />
          </>
        )}
        <FinishGoal goal={g} className="mt-6" />
      </section>
    );
  });
}
