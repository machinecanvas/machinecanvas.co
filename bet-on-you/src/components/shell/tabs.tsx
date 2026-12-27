"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const RITUAL = [["/ritual", "Water"], ["/daydream", "Daydream"], ["/move", "Move"], ["/evidence", "Evidence"]] as const;
const PEOPLE = [["/people", "The list"], ["/me", "Your profile"]] as const;
const WINS = [["/payouts", "Rewards"], ["/form", "Progress"]] as const;

/** The practice around the daily steps: set it, see it, move on it, spot it. */
export const PracticeTabs = () => <Tabs label="Ritual" tabs={RITUAL} className="grid-cols-4" />;

/** What you've won, and how you're running. */
export const WinsTabs = () => <Tabs label="Wins" tabs={WINS} className="grid-cols-2" />;

/** Everyone's scary goals, and your own. */
export const PeopleTabs = () => <Tabs label="People" tabs={PEOPLE} className="grid-cols-2" />;

function Tabs({ label, tabs, className }: { label: string; tabs: readonly (readonly [href: string, label: string])[]; className: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className={cn("mb-5 grid gap-1 panel p-1", className)}>
      {tabs.map(([href, text]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("grid h-11 place-items-center rounded-lg font-bold", path === href ? "bg-slip text-slip-ink" : "hover:bg-felt-raised")}>{text}</Link>
      ))}
    </nav>
  );
}
