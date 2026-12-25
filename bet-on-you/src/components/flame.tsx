import { cn } from "@/lib/utils";

/** Cold at zero, then hotter as the streak grows. */
export function Flame({ streak, className }: { streak: number; className?: string }) {
  const lit = streak > 0;
  return (
    <svg viewBox="0 0 24 28" className={cn("size-6", className)} aria-hidden>
      <path
        className={lit ? "flame-tongue" : undefined}
        fill={lit ? "var(--flame)" : "var(--rail)"}
        d="M12 1c1 5 8 8 8 16a8 8 0 0 1-16 1c0-4 2-6 3-9 1 2 2 3 3 3 1-4-1-7 2-11z"
      />
      {lit && (
        <path className="flame-core" fill="var(--flame-core)" d="M12.500 12c.5 3 3.500 4 3.500 8a4 4 0 0 1-8 0c0-2 1-3 1.500-4 .5 1 1 1 1.500 1 .5-2 0-3 1.500-5z" />
      )}
    </svg>
  );
}
