"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { trialLeft } from "@/lib/plus";
import { useGame } from "@/lib/store";

/** How long is left before they'd need to pay. Nothing is locked until there's a way to buy. */
export function TrialCard() {
  const { trialStart, today } = useGame();
  if (!trialStart) return null;
  const left = trialLeft(trialStart, today);
  return (
    <section className="panel flex flex-wrap items-center gap-x-4 gap-y-3 p-5" aria-label="Free trial">
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="text-2xl">{left ? `${left} free ${left === 1 ? "day" : "days"} left` : "Your free days are up"}</h2>
        <p className="mt-1 text-chalk-dim">{left ? "Then £1.99 a month, or less if you pay yearly." : "Keep going for £1.99 a month, or less if you pay yearly."}</p>
      </div>
      <Link href="/plus" className={buttonVariants({ variant: "secondary" })}>See prices</Link>
    </section>
  );
}
