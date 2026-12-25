import { addDays, diffDays } from "./dates";
import { scheduledLegs } from "./engine";
import type { GameData } from "./store";
import type { DateKey } from "./types";

export interface WidgetDay {
  date: DateKey;
  /** The "I am" line to show that day. */
  line: string;
  total: number;
  done: number;
}

const DAYS_AHEAD = 14;

/**
 * What the home screen widget shows, worked out two weeks ahead so it changes at
 * midnight without the app being opened. With several goals, the line takes turns.
 */
export function widgetDays(s: Pick<GameData, "goals" | "days" | "isDemo">, today: DateKey): WidgetDay[] {
  if (s.isDemo || !today) return [];
  return Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)).flatMap((date) => {
    const goals = s.goals.filter((g) => !g.archived);
    if (!goals.length) return [];
    const legs = s.days[date]?.legs ?? scheduledLegs(goals, date);
    const line = goals[Math.abs(diffDays("2026-01-01", date)) % goals.length].statement;
    return [{ date, line, total: legs.length, done: legs.filter((l) => l.doneAt).length }];
  });
}
