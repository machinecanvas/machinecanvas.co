"use client";

import Link from "next/link";
import { Drip } from "@/components/drip/drip";
import { activeRitual, freezeProgress } from "@/lib/ritual";
import { useGame } from "@/lib/store";
import { useNow } from "@/lib/use-now";

/** The way into the ritual from the home screen, or back to one that's under way. */
export function RitualCard() {
  const ritual = activeRitual(useGame((s) => s.rituals));
  const now = useNow();
  const line = !ritual
    ? "Speak your intention into the water."
    : ritual.stage === "freezing"
      ? freezeProgress(ritual, now) === 1 ? "Your ice should be ready. Go and confirm it." : "Your intention is setting solid in the freezer."
      : `"${ritual.intention}" is waiting for its next step.`;
  return (
    <Link href="/ritual" className="flex items-center gap-4 rounded-xl bg-water lip-[var(--water-lip)] p-4 transition-transform active:translate-y-1">
      <Drip form={!ritual || ritual.stage === "speak" ? "drop" : ritual.stage === "steam" ? "cloud" : "ice"} mood={ritual ? "wow" : "happy"} className="w-20 shrink-0" />
      <span className="min-w-0">
        <span className="block font-heading text-3xl leading-none font-extrabold">{ritual ? "Carry on your ritual" : "Water ritual"}</span>
        <span className="mt-1 block leading-snug wrap-break-word">{line}</span>
      </span>
    </Link>
  );
}
