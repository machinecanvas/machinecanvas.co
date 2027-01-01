"use client";

import { Minus, Moon } from "lucide-react";
import { Drip } from "@/components/drip/drip";
import { RewardIcon } from "@/components/reward-icon";
import { formatDay } from "@/lib/dates";
import type { Acca, DayStatus } from "@/lib/engine";
import type { Reward } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";

export const CELL: Record<DayStatus, { label: string; className: string }> = {
  won: { label: "landed", className: "bg-steel" },
  part: { label: "part-landed", className: "bg-ice" },
  miss: { label: "missed", className: "bg-felt-raised text-chalk-dim" },
  rest: { label: "rest day", className: "border border-dashed border-input text-chalk-dim" },
  open: { label: "today, in play", className: "border-4 border-pen" },
  upcoming: { label: "to come", className: "border border-input" },
};

export function AccaBoard({ large }: { large?: boolean }) {
  const { acca, rewards } = useGameView();
  if (!acca) return null;
  return (
    <section className="panel p-5" aria-label="Weekly accumulator">
      <div className="flex items-end justify-between gap-4">
        <h2 className={large ? "text-4xl" : "text-2xl"}>Week {acca.number} accumulator</h2>
        <p className="figures text-3xl whitespace-nowrap">{acca.won}<span className="text-chalk-dim">/{acca.need}</span></p>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1.5">
        {acca.cells.map((c) => (
          <li key={c.date} className="text-center">
            <div className={cn("grid place-items-center rounded-md", large ? "h-20 sm:h-28" : "h-14", CELL[c.status].className)}>
              <CellMark cell={c} />
              <span className="sr-only">{CELL[c.status].label}</span>
            </div>
            <span className={cn("mt-1 block text-sm", c.status === "open" ? "font-bold" : "text-chalk-dim")}>{formatDay(c.date, { weekday: "short" })}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 space-y-2">
        {acca.partialNeed && rewards.weeklyPartial.name && <Rung acca={acca} need={acca.partialNeed} reward={rewards.weeklyPartial} />}
        <Rung acca={acca} need={acca.need} reward={rewards.weekly} main />
      </div>
    </section>
  );
}

function CellMark({ cell }: { cell: Acca["cells"][number] }) {
  if (cell.status === "won") return <Drip still mood="cheer" className="h-11" />;
  if (cell.status === "part") return <Drip still className="h-9" />;
  if (cell.status === "rest") return <Moon className="size-5" aria-hidden />;
  if (cell.status === "miss") return <Minus className="size-5" aria-hidden />;
  if (cell.status === "open") return <span className="figures text-lg">{cell.done}/{cell.total}</span>;
  return null;
}

function Rung({ acca, need, reward, main }: { acca: Acca; need: number; reward: Reward; main?: boolean }) {
  const togo = need - acca.won;
  const state = togo <= 0 ? "Won" : togo > acca.left ? "Next week" : `${togo} to go`;
  return (
    <div className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5", togo <= 0 ? "bg-slip text-slip-ink" : "bg-felt-raised")}>
      <RewardIcon name={reward.icon} className="size-5 shrink-0" />
      <span className={cn("min-w-0 flex-1 leading-tight", main && "font-bold")}>{reward.name}</span>
      <span className="font-bold whitespace-nowrap">{state}</span>
    </div>
  );
}
