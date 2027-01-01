"use client";

import { CalendarRange, Settings, Snowflake, Ticket, Trophy, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame } from "@/components/flame";
import { PEOPLE } from "@/lib/edition";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";
import { Landing } from "./landing";

/** The main places. "also" lists the screens that sit inside each one. */
const NAV: { href: string; label: string; icon: LucideIcon; also: string[] }[] = [
  { href: "/", label: "Today", icon: Ticket, also: ["/live"] },
  { href: "/week", label: "Diary", icon: CalendarRange, also: [] },
  ...(PEOPLE ? [{ href: "/people", label: "People", icon: Users, also: ["/me"] }] : []),
  { href: "/ritual", label: "Ritual", icon: Snowflake, also: ["/daydream", "/move", "/evidence"] },
  { href: "/payouts", label: "Wins", icon: Trophy, also: ["/form"] },
];

export function Wordmark() {
  return (
    <span className="font-heading text-3xl font-black whitespace-nowrap">
      Bet On <span className="inline-block -rotate-3 rounded-lg bg-steel px-1.5 text-chalk">You</span>
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isDemo = useGame((s) => s.isDemo);
  const started = useGame((s) => s.goals.length > 0);
  const reached = useGame((s) => s.goals.some((g) => g.doneOn && g.id === s.profile?.goalId));
  const { today, active, ready, streak, odds } = useGameView();

  if (!today) return <div className="grid min-h-[calc(100dvh-env(safe-area-inset-top))] place-items-center" role="status" aria-label="Loading"><Wordmark /></div>;
  if (path === "/setup") return children;
  if (!active.length && !(reached && path === "/me") && !["/payouts", "/form", "/settings", "/people", "/plus"].includes(path)) return <Landing />;

  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="sticky top-[env(safe-area-inset-top)] hidden h-[calc(100dvh-env(safe-area-inset-top))] flex-col bg-slip p-4 text-slip-ink lg:flex">
        <Link href="/" className="mb-8 px-2"><Wordmark /></Link>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {NAV.map(({ also, ...n }) => <NavLink key={n.href} {...n} active={path === n.href || also.includes(path)} badge={n.href === "/payouts" ? ready.length : 0} side />)}
          <div className="mt-auto">
            <NavLink href="/settings" label="Settings" icon={Settings} active={path === "/settings"} badge={0} side />
          </div>
        </nav>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-[env(safe-area-inset-top)] z-30 bg-slip text-slip-ink">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 lg:justify-end">
            <Link href="/" className="mr-auto lg:hidden"><Wordmark /></Link>
            {started && (
              <Link href="/form" className="flex h-10 items-center gap-1.5 rounded-lg bg-slip-shade px-2.5" aria-label={`${streak} day streak`}>
                <Flame streak={streak} className="size-5" />
                <span className="figures text-2xl">{streak}</span>
              </Link>
            )}
            {odds[0] && (
              <Link href="/form" className="flex h-10 items-center rounded-lg bg-slip-shade px-2.5" aria-label={`Your odds are ${odds[0].price.label}`}>
                <span className="figures text-2xl text-steel">{odds[0].price.label}</span>
              </Link>
            )}
            <Link href="/settings" className="grid size-10 place-items-center rounded-lg lg:hidden" aria-label="Settings"><Settings className="size-5" /></Link>
          </div>
        </header>
        {isDemo && (
          <div className="flex flex-wrap items-center justify-center gap-x-3 bg-felt-raised px-4 py-2 text-center text-sm">
            <span>This is demo data.</span>
            <Link href="/setup" className="font-bold text-hot underline underline-offset-4">Place your own bet</Link>
          </div>
        )}
        <main className="mx-auto max-w-6xl overflow-x-clip px-4 pt-6 pb-28 lg:px-8 lg:pb-12">{children}</main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t-4 border-rail bg-felt pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ also, ...n }) => <NavLink key={n.href} {...n} active={path === n.href || also.includes(path)} badge={n.href === "/payouts" ? ready.length : 0} />)}
      </nav>
    </div>
  );
}

function NavLink({ href, label, icon: Icon, active, badge, side }: { href: string; label: string; icon: LucideIcon; active: boolean; badge: number; side?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center font-bold transition-colors",
        side ? "h-12 gap-3 rounded-lg px-3 text-slip-ink hover:bg-slip-shade" : "h-17 flex-col justify-center gap-0.5 text-[13px] text-chalk-dim",
        active && (side ? "bg-steel text-chalk hover:bg-steel" : "text-hot"),
      )}
    >
      <span className={cn("grid h-8 place-items-center rounded-full transition-colors", !side && "w-12", !side && active && "bg-steel text-chalk")}><Icon className="size-5.5" strokeWidth={2.500} aria-hidden /></span>
      {label}
      {badge > 0 && (
        <span className={cn("grid h-5 min-w-5 place-items-center rounded-full bg-pop px-1 text-[13px] text-chalk", side ? "ml-auto" : "absolute top-1.5 left-1/2 ml-2")}>
          {badge}<span className="sr-only"> ready to collect</span>
        </span>
      )}
    </Link>
  );
}
