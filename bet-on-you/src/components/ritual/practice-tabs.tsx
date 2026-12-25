"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [["/ritual", "Water"], ["/daydream", "Daydream"], ["/move", "Move"], ["/evidence", "Evidence"]] as const;

/** The practice around the daily steps: set it, see it, move on it, spot it. */
export function PracticeTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Ritual" className="mb-5 grid grid-cols-4 gap-1 rounded-xl bg-felt p-1">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("grid h-11 place-items-center rounded-lg font-bold", path === href ? "bg-slip text-slip-ink" : "hover:bg-felt-raised")}>{label}</Link>
      ))}
    </nav>
  );
}
