"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useLive } from "@/lib/live";
import { clock, endingFor, pounds, split } from "@/lib/people";
import { useMe } from "./use-me";

/** The nudge on the home screen: tell people about the big one, then keep it in sight. */
export function PotCard() {
  const me = useMe();
  const live = useLive();
  const theirs = me ? split(me.pot, endingFor(me.daysLeft)).theirs : 0;
  return (
    <section className="rounded-xl bg-pop lip-[var(--pop-lip)] p-5 text-chalk" aria-labelledby="ultimate">
      <h2 id="ultimate" className="text-3xl">{me ? (theirs ? `${pounds(theirs)} waiting for you` : "Your ultimate goal") : "Would people back you?"}</h2>
      <p className="mt-2 leading-snug">{me ? <><b>{me.goal}.</b> {clock(me.daysLeft, me.pot)}, and {me.left.toLocaleString("en-GB")} {me.left === 1 ? "step" : "steps"} to go.</> : "Answer four questions about the goal that scares you, and it goes on your profile."}</p>
      {!!me?.pot && <p className="mt-2 text-sm">{live ? "Practice money" : "Preview money"} for now.</p>}
      <Link href="/me" className={buttonVariants({ variant: "outline", className: "mt-4" })}>{me ? "See my profile" : "Make my profile"}</Link>
    </section>
  );
}
