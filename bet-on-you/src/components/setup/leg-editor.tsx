"use client";

import { Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { PlannedLeg } from "@/lib/ai/types";
import { STRETCHES } from "@/lib/road";
import { cn } from "@/lib/utils";

export type DraftLeg = PlannedLeg & { id?: string };

const WEEK = [[1, "M", "Monday"], [2, "T", "Tuesday"], [3, "W", "Wednesday"], [4, "T", "Thursday"], [5, "F", "Friday"], [6, "S", "Saturday"], [0, "S", "Sunday"]] as const;

/** Every leg needs a name and at least one day, or it can never be landed. No stretch may be empty. */
export const legsAreValid = (legs: DraftLeg[]) =>
  legs.length > 0 && legs.every((l) => l.title.trim() && l.days.length) && STRETCHES.every((p) => legs.some((l) => l.phase === undefined || l.phase === p));

export function LegEditor({ legs, onChange }: { legs: DraftLeg[]; onChange: (legs: DraftLeg[]) => void }) {
  const patch = (i: number, p: Partial<DraftLeg>) => onChange(legs.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (
    <div>
      <ul className="grid gap-3">
        {legs.map((leg, i) => (
          <li key={leg.id ?? i} className="min-w-0 panel p-4">
            <div className="flex gap-2">
              <Textarea id={`leg-${i}`} aria-label={`Leg ${i + 1}`} value={leg.title} maxLength={90} placeholder="What needs doing?" onChange={(e) => patch(i, { title: e.target.value })} rows={1} className="min-h-11 resize-none font-bold" />
              <Button variant="ghost" size="icon" onClick={() => onChange(legs.filter((_, j) => j !== i))} aria-label={`Remove leg ${i + 1}`}><X /></Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex max-w-full gap-1" role="group" aria-label={`Days for leg ${i + 1}`}>
                {WEEK.map(([d, letter, name]) => {
                  const on = leg.days.includes(d);
                  return (
                    <button key={d} type="button" aria-pressed={on} aria-label={name} onClick={() => patch(i, { days: on ? leg.days.filter((x) => x !== d) : [...leg.days, d] })}
                      className={cn("h-11 w-9 min-w-0 shrink rounded-md font-bold", on ? "bg-slip text-slip-ink" : "bg-felt-raised text-chalk-dim")}>
                      {letter}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" disabled={leg.minutes <= 5} onClick={() => patch(i, { minutes: leg.minutes - 5 })} aria-label="5 minutes less"><Minus /></Button>
                <span className="w-16 text-center font-bold">{leg.minutes} min</span>
                <Button variant="ghost" size="icon" disabled={leg.minutes >= 180} onClick={() => patch(i, { minutes: leg.minutes + 5 })} aria-label="5 minutes more"><Plus /></Button>
              </div>
            </div>
            {!leg.days.length && <p className="mt-2 text-destructive">Pick at least one day.</p>}
          </li>
        ))}
      </ul>
      {legs.length < 8 && (
        <Button variant="outline" className="mt-3 w-full" onClick={() => onChange([...legs, { title: "", minutes: 10, effort: 2, days: [1, 2, 3, 4, 5], tip: "Just start.", starter: "Do the first tiny bit." }])}>
          <Plus /> Add a leg
        </Button>
      )}
    </div>
  );
}
