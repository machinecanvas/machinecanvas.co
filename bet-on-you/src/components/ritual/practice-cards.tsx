"use client";

import { Cloud, Eye } from "lucide-react";
import Link from "next/link";
import { toKey } from "@/lib/dates";
import { useGame } from "@/lib/store";

/** Daydream and evidence, from the home screen. */
export function PracticeCards() {
  const today = useGame((s) => s.today);
  const dreams = useGame((s) => s.daydreams[s.today] ?? 0);
  const spotted = useGame((s) => s.signs).filter((x) => toKey(new Date(x.at)) === today).length;
  const cards = [
    { href: "/daydream", label: "Daydream", icon: Cloud, line: dreams ? `${dreams} today` : "See it as done" },
    { href: "/evidence", label: "Evidence", icon: Eye, line: spotted ? `${spotted} spotted today` : "Spot a sign" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {cards.map(({ href, label, icon: Icon, line }) => (
        <Link key={href} href={href} className="rounded-xl bg-felt p-4 transition-colors hover:bg-felt-raised">
          <Icon className="size-6" aria-hidden />
          <span className="mt-2 block font-heading text-2xl leading-none font-extrabold">{label}</span>
          <span className="mt-1 block text-chalk-dim">{line}</span>
        </Link>
      ))}
    </div>
  );
}
