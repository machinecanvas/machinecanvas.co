"use client";

import { useState } from "react";
import { Choice } from "@/components/choice";
import { roadStops, STRETCHES } from "@/lib/road";
import { LegEditor, type DraftLeg } from "./leg-editor";

/** Edits the steps one stretch of the road at a time. Older goals have only one set. */
export function StretchEditor({ legs, road, dream, months, onChange }: { legs: DraftLeg[]; road: string[]; dream: string; months: number; onChange: (legs: DraftLeg[]) => void }) {
  const [phase, setPhase] = useState(0);
  if (legs.every((l) => l.phase === undefined)) return <LegEditor legs={legs} onChange={onChange} />;
  const stops = roadStops(road, dream, months);
  const mine = legs.filter((l) => l.phase === phase);
  return (
    <div>
      <Choice label="Stretch" value={phase} onChange={setPhase} options={STRETCHES.map((p) => ({ value: p, label: p ? `To ${stops[p]?.when.toLowerCase()}` : "Now" }))} />
      <p className="mt-4 mb-3 text-lg">Heading for: <strong>{stops[phase]?.title}</strong></p>
      <LegEditor key={phase} legs={mine} onChange={(next) => onChange(STRETCHES.flatMap((p) => (p === phase ? next.map((l) => ({ ...l, phase })) : legs.filter((l) => l.phase === p))))} />
      {!mine.length && <p className="mt-2 text-destructive">Add at least one leg to this stretch.</p>}
    </div>
  );
}
