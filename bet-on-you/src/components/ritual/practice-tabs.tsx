"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [["/ritual", "Water"], ["/daydream", "Daydream"], ["/evidence", "Evidence"]] as const;

/** The three things to do besides the steps: set it, see it, spot it. */
export function PracticeTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Ritual" className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-felt p-1">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("grid h-11 place-items-center rounded-lg font-bold", path === href ? "bg-slip text-slip-ink" : "hover:bg-felt-raised")}>{label}</Link>
      ))}
    </nav>
  );
}
