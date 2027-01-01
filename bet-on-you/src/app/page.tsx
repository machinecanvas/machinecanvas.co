import { AccaBoard } from "@/components/board/acca-board";
import { PriceBoard } from "@/components/board/price-board";
import { DaySlip } from "@/components/slip/day-slip";
import { CheckInCard } from "@/components/goal/check-in-card";
import { TimeUp } from "@/components/goal/finish-goal";
import { PEOPLE } from "@/lib/edition";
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
        <div className="grid min-w-0 gap-5 [&>*]:min-w-0">
          <TimeUp />
          <DaySlip />
          <QuietDay />
          <MorningLine />
          <CheckInCard />
        </div>
        <div className="grid min-w-0 gap-5 [&>*]:min-w-0">
          {PEOPLE && <PotCard />}
          {PEOPLE && <TrialCard />}
          <PriceBoard />
          <LevelBar />
          <div className="grid gap-4"><RitualCard /><PracticeCards /></div>
          <AccaBoard />
        </div>
      </div>
    </>
  );
}
