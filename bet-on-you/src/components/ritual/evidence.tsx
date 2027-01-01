"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Drip } from "@/components/drip/drip";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addDays, formatDay, toKey } from "@/lib/dates";
import { buzz } from "@/lib/native";
import { useGame } from "@/lib/store";
import type { DateKey, Sign } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";
import { useNow } from "@/lib/use-now";

const byDay = (signs: Sign[]) => {
  const days = new Map<DateKey, Sign[]>();
  for (const s of signs) {
    const key = toKey(new Date(s.at));
    days.set(key, [...(days.get(key) ?? []), s]);
  }
  return [...days];
};

export function Evidence() {
  const signs = useGame((s) => s.signs);
  const readBackOn = useGame((s) => s.readBackOn);
  const { addSign, removeSign, readBack } = useGame.getState();
  const { today, active, log } = useGameView();
  const [text, setText] = useState("");
  const evening = new Date(useNow()).getHours() >= 18;
  const landed = log?.legs.filter((l) => l.doneAt) ?? [];
  const mine = signs.filter((s) => toKey(new Date(s.at)) === today);
  const ready = text.trim().length >= 3;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
      <div className="grid gap-5">
        <form
          className="panel-slip p-5 text-slip-ink sm:p-8"
          onSubmit={(e) => { e.preventDefault(); if (!ready) return; addSign(text.trim()); setText(""); buzz("tap"); }}
        >
          <Drip mood="wow" className="float-right w-24" />
          <h1 className="text-5xl font-black sm:text-6xl">Spot the evidence</h1>
          <p className="mt-3 text-lg">Seeing is believing. Look for small signs that it&apos;s already moving your way, and write down every one.</p>
          <Label htmlFor="sign" className="mt-5 mb-1 block text-base font-bold">What did you notice?</Label>
          <p id="sign-help" className="mb-2 text-slip-dim">A coin on the floor, a discount, the right message at the right time. Nothing is too small.</p>
          <Textarea id="sign" aria-describedby="sign-help" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} className="min-h-20 bg-felt text-lg text-chalk" />
          <Button type="submit" variant="paper" size="lg" className="mt-4 w-full" disabled={!ready}>Log it</Button>
        </form>

        {evening && (mine.length > 0 || landed.length > 0) && (
          <section className="panel-ice p-5" aria-labelledby="read-back">
            {readBackOn === today ? (
              <>
                <h2 id="read-back" className="text-4xl">You know it now</h2>
                <p className="mt-2 text-lg">Not hoping, not wanting. Take that feeling to bed with you.</p>
                <Link href="/daydream" className={buttonVariants({ className: "mt-4" })}>Drift off in it</Link>
              </>
            ) : (
              <>
                <h2 id="read-back" className="text-4xl">Read it back before bed</h2>
                <ul className="mt-3 grid gap-2 text-lg">
                  {mine.map((s) => <li key={s.id} className="wrap-break-word">{s.text}</li>)}
                  {landed.map((l) => <li key={l.legId} className="wrap-break-word">You did it: {l.title}</li>)}
                </ul>
                <p className="mt-4 text-lg">Now say it, and stay with how it feels.</p>
                <p className="mt-1 font-heading text-4xl leading-none font-black text-hot wrap-break-word">{active[0]?.statement}</p>
                <Button size="lg" className="mt-4 w-full" onClick={readBack}>I feel it</Button>
              </>
            )}
          </section>
        )}
      </div>

      <section className="panel p-5">
        <h2 className="text-3xl">Your journal</h2>
        {signs.length ? (
          byDay(signs).map(([day, list]) => (
            <div key={day} className="mt-4">
              <h3 className="text-xl">{day === today ? "Today" : day === addDays(today, -1) ? "Yesterday" : formatDay(day)}</h3>
              <ul className="mt-1 divide-y">
                {list.map((s) => (
                  <li key={s.id} className="flex items-start gap-2 py-1">
                    <span className="min-w-0 flex-1 py-2 leading-snug wrap-break-word">{s.text}</span>
                    <Button variant="ghost" size="icon" aria-label={`Remove "${s.text}"`} onClick={() => removeSign(s.id)}><X /></Button>
                  </li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <p className="mt-2 text-chalk-dim">Everything you notice is kept here. Come back in the evening to read the day&apos;s evidence before bed.</p>
        )}
      </section>
    </div>
  );
}
