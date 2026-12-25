import { AccaBoard } from "@/components/board/acca-board";
import { PriceBoard } from "@/components/board/price-board";
import { DaySlip } from "@/components/slip/day-slip";
import { MorningLine } from "@/components/slip/morning-line";
import { QuietDay } from "@/components/slip/quiet-day";

export default function SlipPage() {
  return (
    <>
      <MorningLine />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <div>
          <DaySlip />
          <QuietDay />
        </div>
        <div className="grid gap-5">
          <PriceBoard />
          <AccaBoard />
        </div>
      </div>
    </>
  );
}
