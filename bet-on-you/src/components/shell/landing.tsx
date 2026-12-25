"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { buttonVariants, Button } from "@/components/ui/button";
import { PenTick } from "@/components/slip/pen-tick";
import { FieldLines } from "@/components/slip/pull";
import { Stamp } from "@/components/slip/stamp";
import { useGame } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Wordmark } from "./app-shell";

const SAMPLE = [["Run or run-walk at chatting pace", 30], ["Stretch calves, hips and hamstrings", 10], ["Lay out tomorrow's kit", 5]] as const;

/** The sample slip is white here, so it stands out from the green page. */
const PAPER = { "--slip": "var(--felt)", "--slip-ink": "var(--chalk)", "--slip-dim": "var(--chalk-dim)" } as React.CSSProperties;

export function Landing() {
  const router = useRouter();
  const loadDemo = useGame((s) => s.loadDemo);
  const returning = useGame((s) => s.goals.length > 0);

  return (
    <div className="overflow-clip bg-slip text-slip-ink">
    <main className="relative isolate mx-auto overflow-x-clip grid min-h-[calc(100dvh-env(safe-area-inset-top))] max-w-6xl grid-rows-[auto_1fr] px-5 py-6">
      <div className="flex items-center justify-between">
        <Wordmark />
        {returning && <Link href="/payouts" className="font-bold underline underline-offset-4">Your payouts</Link>}
      </div>
      <div className="grid items-center gap-12 py-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="text-[clamp(4.5rem,15vw,9rem)] leading-[0.82] font-black">
            {returning ? "Back for another?" : "Back yourself."}
          </h1>
          <p className="mt-6 max-w-[42ch] text-lg text-slip-dim">
            You&apos;re the favourite here. Say the dream out loud, set your intention, and take a few small steps towards it every day. Land them and collect the rewards you picked.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/setup" className={cn(buttonVariants({ variant: "paper", size: "lg" }))}>{returning ? "Place a new bet" : "Place your first bet"}</Link>
            {!returning && (
              <Button size="lg" variant="ghost" className="border-slip-ink hover:bg-slip-shade hover:text-slip-ink" onClick={() => { loadDemo(); router.push("/"); }}>See a demo</Button>
            )}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm rotate-3" style={PAPER} aria-hidden>
          <FieldLines lines={8} className="absolute -inset-x-6 -inset-y-16 -z-10 h-[calc(100%+8rem)] w-[calc(100%+3rem)] text-steel" strength={0.6} />
          <div className="slip-paper torn">
            <div className="px-6 py-4">
              <p className="font-heading text-4xl font-black">Run a 5k</p>
              <ul className="mt-4">
                {SAMPLE.map(([title, min]) => (
                  <li key={title} className="perforated flex items-center gap-3 py-3.5 leading-tight font-bold">
                    <PenTick done />
                    <span className="flex-1">{title}</span>
                    <span className="font-normal text-slip-dim">{min} min</span>
                  </li>
                ))}
              </ul>
              <div className="perforated flex items-end justify-between pt-4">
                <span className="leading-tight">Returns<b className="block font-heading text-3xl">Friday takeaway</b></span>
              </div>
            </div>
          </div>
          <Stamp className="absolute right-2 bottom-5">Landed</Stamp>
        </div>
      </div>
    </main>
    </div>
  );
}
