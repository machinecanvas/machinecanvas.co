"use client";

import { Cloud, Eye, Footprints } from "lucide-react";
import Link from "next/link";
import { toKey } from "@/lib/dates";
import { useGame } from "@/lib/store";
import { cn } from "@/lib/utils";

/** The rest of the practice, from the home screen. */
export function PracticeCards() {
  const today = useGame((s) => s.today);
  const dreams = useGame((s) => s.daydreams[s.today] ?? 0);
  const spotted = useGame((s) => s.signs).filter((x) => toKey(new Date(x.at)) === today).length;
  const move = useGame((s) => s.move);
  const cards = [
    { href: "/daydream", label: "Daydream", icon: Cloud, tint: "bg-pop lip-[var(--pop-lip)]", line: dreams ? `${dreams} today` : "See it as done" },
    { href: "/move", label: "Move", icon: Footprints, tint: "bg-flame lip-[var(--flame-lip)]", line: move ? "Yours is waiting" : "Do one real thing" },
    { href: "/evidence", label: "Evidence", icon: Eye, tint: "bg-steel lip-[var(--steel-lip)]", line: spotted ? `${spotted} spotted today` : "Spot a sign" },
  ];
  return (
    <div className="grid grid-cols-3 gap-3">
      {cards.map(({ href, label, icon: Icon, tint, line }) => (
        <Link key={href} href={href} className={cn("rounded-xl p-3 text-chalk transition-transform active:translate-y-1", tint)}>
          <span className="grid size-11 place-items-center rounded-full bg-felt"><Icon className="size-6" strokeWidth={2.500} aria-hidden /></span>
          <span className="mt-2 block font-heading text-2xl leading-none font-extrabold">{label}</span>
          <span className="mt-1 block leading-tight font-bold">{line}</span>
        </Link>
      ))}
    </div>
  );
}
