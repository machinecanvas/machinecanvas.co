"use client";

import { Flame } from "@/components/flame";
import { formatDay } from "@/lib/dates";
import { dayProgress, dayStatus, formRating, OPENING_PRICE, priceFor, type DayStatus } from "@/lib/engine";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";

const MARK: Partial<Record<DayStatus, [letter: string, word: string, className: string]>> = {
  won: ["W", "Landed", "bg-slip text-slip-ink"],
  part: ["P", "Part-landed", "bg-felt-raised text-slip"],
  miss: ["–", "Missed", "bg-felt-raised text-chalk-dim"],
  rest: ["R", "Rest day", "border border-dashed border-input text-chalk-dim"],
  open: ["", "In play", "border-2 border-flare"],
};

const verdict = (form: number) =>
  form >= 85 ? "Red-hot favourite" : form >= 70 ? "In serious form" : form >= 50 ? "Finding your feet" : form >= 30 ? "Everything to play for" : "Due a good day";

export function FormGuide() {
  const { days, rules, startDate } = useGame();
  const { today, form, streak, best } = useGameView();
  const played = Object.keys(days).filter((d) => d <= today).sort();
  const recent = played.slice(-28);
  const history = played.slice(-7).reverse();
  const landed = played.filter((d) => dayStatus(days[d], rules, d, today) === "won").length;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-xl bg-felt p-6">
        <h2 className="text-2xl">Form rating</h2>
        <p className="figures mt-3 text-[9rem] text-slip">{form}</p>
        <div className="mt-3 h-3 overflow-hidden rounded-xs bg-felt-raised" role="meter" aria-label="Form rating" aria-valuenow={form} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-slip transition-[width] duration-500" style={{ width: `${form}%` }} />
        </div>
        <p className="mt-3 text-lg font-bold">{verdict(form)}</p>
        <p className="mt-1 text-chalk-dim">Built from the share of legs you land, with recent days counting most.</p>
      </section>

      <section className="flex flex-col rounded-xl bg-felt p-6">
        <h2 className="text-2xl">Streak</h2>
        <div className="mt-3 flex items-end gap-4">
          <Flame streak={streak} className="h-32 w-28" />
          <p className="figures text-[9rem]">{streak}</p>
        </div>
        <dl className="mt-auto flex gap-10 pt-4">
          <div><dt className="text-chalk-dim">Best streak</dt><dd className="figures text-4xl">{best}</dd></div>
          <div><dt className="text-chalk-dim">Days landed</dt><dd className="figures text-4xl">{landed}</dd></div>
        </dl>
        <p className="mt-3 text-chalk-dim">Rest days and part-landed days hold your streak.</p>
      </section>

      <section className="rounded-xl bg-felt p-6">
        <h2 className="text-2xl">Last four weeks</h2>
        <ol className="mt-4 grid grid-cols-7 gap-1.5">
          {recent.map((d) => {
            const [letter, word, className] = MARK[dayStatus(days[d], rules, d, today)]!;
            return (
              <li key={d} title={`${formatDay(d)}: ${word}`} className={cn("figures grid h-12 place-items-center rounded-md text-2xl", className)}>
                <span aria-hidden>{letter}</span><span className="sr-only">{formatDay(d)}: {word}</span>
              </li>
            );
          })}
          {Array.from({ length: 28 - recent.length }, (_, i) => <li key={i} aria-hidden className="h-12 rounded-md border border-rail" />)}
        </ol>
        <p className="mt-3 text-sm text-chalk-dim">W landed, P part-landed, R rest, – missed</p>
      </section>

      <section className="rounded-xl bg-felt p-6">
        <h2 className="text-2xl">Price history</h2>
        <table className="mt-3 w-full">
          <thead className="sr-only"><tr><th>Day</th><th>Legs</th><th>Price</th></tr></thead>
          <tbody className="divide-y">
            {history.map((d) => {
              const p = dayProgress(days[d], rules);
              return (
                <tr key={d}>
                  <td className="py-2">{d === today ? "Now" : formatDay(d)}</td>
                  <td className="py-2 text-chalk-dim">{p.total ? `${p.done} of ${p.total} legs` : "Rest"}</td>
                  <td className="figures py-2 text-right text-2xl">{priceFor(formRating(days, rules, d, today)).label}</td>
                </tr>
              );
            })}
            {played[0] === startDate && played.length <= 7 && (
              <tr><td className="py-2">Opening price</td><td /><td className="figures py-2 text-right text-2xl">{OPENING_PRICE.label}</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
