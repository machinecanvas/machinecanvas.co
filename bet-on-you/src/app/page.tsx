import { AccaBoard } from "@/components/board/acca-board";
import { PriceBoard } from "@/components/board/price-board";
import { DaySlip } from "@/components/slip/day-slip";
import { MorningLine } from "@/components/slip/morning-line";
import { QuietDay } from "@/components/slip/quiet-day";

import { PracticeCards } from "@/components/ritual/practice-cards";
import { RitualCard } from "@/components/ritual/ritual-card";
import { PotCard } from "@/components/people/pot-card";
import { TrialCard } from "@/components/people/trial-card";
import { LevelBar, YouHero } from "@/components/you/you-hero";

export default function SlipPage() {
  return (
    <>
      <YouHero />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <div className="grid gap-5">
          <DaySlip />
          <QuietDay />
          <MorningLine />
        </div>
        <div className="grid gap-5">
          <PotCard />
          <TrialCard />
          <PriceBoard />
          <LevelBar />
          <div className="grid gap-4"><RitualCard /><PracticeCards /></div>
          <AccaBoard />
        </div>
      </div>
    </>
  );
}
