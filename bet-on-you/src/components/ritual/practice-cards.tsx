"use client";

import { Cloud, Eye, Footprints } from "lucide-react";
import Link from "next/link";
import { toKey } from "@/lib/dates";
import { useGame } from "@/lib/store";

/** The rest of the practice, from the home screen. */
export function PracticeCards() {
  const today = useGame((s) => s.today);
  const dreams = useGame((s) => s.daydreams[s.today] ?? 0);
  const spotted = useGame((s) => s.signs).filter((x) => toKey(new Date(x.at)) === today).length;
  const move = useGame((s) => s.move);
  const cards = [
    { href: "/daydream", label: "Daydream", icon: Cloud, line: dreams ? `${dreams} today` : "See it as done" },
    { href: "/move", label: "Move", icon: Footprints, line: move ? "Yours is waiting" : "Do one real thing" },
    { href: "/evidence", label: "Evidence", icon: Eye, line: spotted ? `${spotted} spotted today` : "Spot a sign" },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {cards.map(({ href, label, icon: Icon, line }) => (
        <Link key={href} href={href} className="rounded-xl bg-felt p-3 transition-colors hover:bg-felt-raised">
          <Icon className="size-6" aria-hidden />
          <span className="mt-2 block font-heading text-2xl leading-none font-extrabold">{label}</span>
          <span className="mt-1 block text-chalk-dim">{line}</span>
        </Link>
      ))}
    </div>
  );
}
