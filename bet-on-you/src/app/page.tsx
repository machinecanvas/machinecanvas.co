import { AccaBoard } from "@/components/board/acca-board";
import { PriceBoard } from "@/components/board/price-board";
import { DaySlip } from "@/components/slip/day-slip";
import { MorningLine } from "@/components/slip/morning-line";
import { QuietDay } from "@/components/slip/quiet-day";

import { PracticeCards } from "@/components/ritual/practice-cards";
import { RitualCard } from "@/components/ritual/ritual-card";
import { YouHero } from "@/components/you/you-hero";

export default function SlipPage() {
  return (
    <>
      <YouHero />
      <MorningLine />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <div>
          <DaySlip />
          <QuietDay />
        </div>
        <div className="grid gap-5">
          <div className="grid gap-2"><RitualCard /><PracticeCards /></div>
          <PriceBoard />
          <AccaBoard />
        </div>
      </div>
    </>
  );
}
