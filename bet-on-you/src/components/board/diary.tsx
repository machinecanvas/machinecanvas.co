"use client";

import { Check, ChevronLeft, ChevronRight, Flag, Minus, Moon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addDays, formatDay, fromKey, toKey, weekday } from "@/lib/dates";
import { dayStatus, scheduledLegs } from "@/lib/engine";
import { roadStops, stopDay } from "@/lib/road";
import { useGame } from "@/lib/store";
import type { DateKey } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";
import { CELL } from "./acca-board";

const monthOf = (d: DateKey) => d.slice(0, 7);
const shift = (month: string, n: number) => {
  const d = fromKey(`${month}-01`);
  d.setMonth(d.getMonth() + n);
  return monthOf(toKey(d));
};

/** The whole plan on a calendar: what's done, what's today, and every step still to come. */
export function Diary() {
  const { today, active, rules } = useGameView();
  const days = useGame((s) => s.days);
  const startDate = useGame((s) => s.startDate);
  const notes = useGame((s) => s.notes);
  const writeNote = useGame((s) => s.writeNote);
  const { morningBell, morningTime } = useGame((s) => s.settings);
  const [month, setMonth] = useState(monthOf(today));
  const [picked, setPicked] = useState(today);

  const stops = new Map(active.flatMap((g) => {
    const { road, months } = g;
    if (!road?.length || !months) return [];
    return roadStops(road, g.title, months).map((s, i) => [addDays(g.startsOn, stopDay(i, months)), s.title] as const);
  }));
  const last = [...stops.keys(), today].sort().at(-1)!;
  const first = startDate && startDate < today ? startDate : today;

  const first1 = `${month}-01`;
  const blanks = (weekday(first1) + 6) % 7;
  const dates: DateKey[] = [];
  for (let d = first1; monthOf(d) === month; d = addDays(d, 1)) dates.push(d);

  const legsFor = (d: DateKey) => (d <= today ? days[d]?.legs ?? [] : scheduledLegs(active, d));
  const statusOf = (d: DateKey) => (d > today && !legsFor(d).length ? "rest" : dayStatus(days[d], rules, d, today));
  const legs = legsFor(picked);

  return (
    <section className="panel p-4 sm:p-5" aria-label="Calendar">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl" aria-live="polite">{formatDay(first1, { month: "long", year: "numeric" })}</h2>
        <div className="flex">
          <Button variant="ghost" size="icon" disabled={month <= monthOf(first)} onClick={() => setMonth(shift(month, -1))} aria-label="Month before"><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" disabled={month >= monthOf(last)} onClick={() => setMonth(shift(month, 1))} aria-label="Month after"><ChevronRight /></Button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-sm text-chalk-dim" aria-hidden>{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {dates.map((d, i) => {
          const status = statusOf(d);
          const stop = stops.get(d);
          return (
            <button key={d} type="button" aria-pressed={d === picked} onClick={() => setPicked(d)} style={i ? undefined : { gridColumnStart: blanks + 1 }}
              aria-label={`${formatDay(d, { weekday: "long", day: "numeric", month: "long" })}, ${stop ?? CELL[status].label}`}
              className={cn("relative grid h-12 min-w-0 place-items-center rounded-lg font-bold", d < first ? "text-chalk-dim" : CELL[status].className, stop && "bg-pop", d === picked && "outline-3 outline-offset-1 outline-chalk")}>
              {stop ? <Flag className="size-5" aria-hidden /> : Number(d.slice(8))}
            </button>
          );
        })}
      </div>

      <div className="mt-5 border-t border-input pt-4" role="region" aria-label="Chosen day">
        <h3 className="text-2xl">{picked === today ? "Today" : formatDay(picked, { weekday: "long", day: "numeric", month: "long" })}</h3>
        {stops.has(picked) && <p className="mt-2 flex items-center gap-2 font-bold"><Flag className="size-5 shrink-0" aria-hidden />{stops.get(picked)}</p>}
        {legs.length ? (
          <ul className="mt-2">
            {legs.map((l) => (
              <li key={l.legId} className="flex items-center gap-3 border-b border-input py-2.5 leading-tight last:border-0">
                {picked <= today && (l.doneAt ? <Check className="size-5 shrink-0 text-hot" aria-label="Done" /> : <Minus className="size-5 shrink-0 text-chalk-dim" aria-label="Not done" />)}
                <span className="min-w-0 flex-1">{l.title}</span>
                <span className="shrink-0 text-chalk-dim">{l.minutes} min</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 flex items-center gap-2 text-chalk-dim"><Moon className="size-5" aria-hidden />{picked < first ? "Before you started." : "Rest day. Nothing to do but recharge."}</p>
        )}
        {picked === today && legs.some((l) => !l.doneAt) && <Link href="/" className={buttonVariants({ className: "mt-3" })}>Tick them off</Link>}
        {picked >= first && picked <= today && (
          <div className="mt-5">
            <Label htmlFor="note" className="mb-2 block text-base font-bold">{picked === today ? "How's today going?" : "How did it go?"}</Label>
            <Textarea id="note" value={notes[picked] ?? ""} maxLength={500} placeholder="Just for you. Nobody else sees it." onChange={(e) => writeNote(picked, e.target.value)} className="bg-felt" />
          </div>
        )}
        {picked > today && !!legs.length && <p className="mt-3 text-sm text-chalk-dim">{morningBell ? `We'll remind you at ${morningTime}.` : <>Reminders are off. <Link href="/settings" className="font-bold underline underline-offset-4">Turn them on</Link></>}</p>}
      </div>
    </section>
  );
}
