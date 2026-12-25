/**
 * The water ritual. An intention is made clear, spoken into the water, let out
 * with the steam, set solid as ice, and confirmed with the ice cube. Each stage waits for the
 * person to say it's done, because the real kettle and freezer set the pace.
 */
export type RitualStage = "speak" | "steam" | "tray" | "freezing" | "cube" | "done";

export interface Ritual {
  id: string;
  intention: string;
  /** Why they want it. Rituals from before this was asked have none. */
  why?: string;
  stage: RitualStage;
  startedAt: number;
  frozenAt: number | null;
  doneAt: number | null;
}

const NEXT: Record<RitualStage, RitualStage> = { speak: "steam", steam: "tray", tray: "freezing", freezing: "cube", cube: "done", done: "done" };

/** Roughly how long a tray takes. A guide only: nobody is locked out by it. */
export const FREEZE_MS = 4 * 3_600_000;

export function advance(r: Ritual, now: number): Ritual {
  const stage = NEXT[r.stage];
  return {
    ...r,
    stage,
    frozenAt: stage === "freezing" ? now : r.frozenAt,
    doneAt: stage === "done" ? (r.doneAt ?? now) : null,
  };
}

/** How frozen it should be by now, from 0 to 1. */
export const freezeProgress = (r: Ritual, now: number) =>
  r.frozenAt ? Math.max(0, Math.min(1, (now - r.frozenAt) / FREEZE_MS)) : 0;

export const activeRitual = (rituals: Ritual[]) => rituals.find((r) => r.stage !== "done") ?? null;
