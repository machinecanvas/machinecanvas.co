import type { Mic } from "lucide-react";
import { cn } from "@/lib/utils";

export function Toggle({ on, onClick, label, icons: [On, Off], className }: { on: boolean; onClick: () => void; label: string; icons: [typeof Mic, typeof Mic]; className?: string }) {
  const Icon = on ? On : Off;
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("grid h-18 place-items-center content-center gap-1 rounded-lg font-bold transition-colors", on ? "bg-steel text-chalk" : "bg-felt-raised", className)}>
      <Icon className="size-5" aria-hidden />{label}
    </button>
  );
}
