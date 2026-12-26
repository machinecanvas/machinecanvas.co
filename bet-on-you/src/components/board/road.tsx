import { Flag } from "lucide-react";
import { roadStops } from "@/lib/road";
import { cn } from "@/lib/utils";

/** Today to the dream, one big stop at a time. */
export function Road({ road, dream, months, daysIn }: { road: string[]; dream: string; months: number; daysIn?: number }) {
  return (
    <ol className="grid">
      {roadStops(road, dream, months, daysIn).map((s, i, all) => {
        const last = i === all.length - 1;
        return (
          <li key={i} aria-current={s.here ? "step" : undefined} className="grid grid-cols-[2.5rem_1fr] gap-x-3">
            <span className="flex flex-col items-center" aria-hidden>
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-full border-3 border-chalk font-heading text-xl", last ? "bg-pop" : s.here || s.past ? "bg-steel" : "bg-felt")}>{last ? <Flag className="size-5" /> : i + 1}</span>
              {!last && <span className={cn("min-h-4 w-1.5 flex-1", s.past ? "bg-steel" : "bg-rail")} />}
            </span>
            <span className={cn("leading-tight", !last && "pb-5")}>
              <span className="block text-sm text-chalk-dim">{s.when}{s.here && daysIn !== undefined && ", heading here now"}</span>
              <span className={cn("block font-bold", last ? "font-heading text-3xl leading-none font-normal" : "text-lg")}>{s.title}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
