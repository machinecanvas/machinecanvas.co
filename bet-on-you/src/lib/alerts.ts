import { addDays, fromKey } from "./dates";
import { scheduledLegs } from "./engine";
import { activeRitual, FREEZE_MS } from "./ritual";
import type { GameData } from "./store";
import type { DateKey } from "./types";

export interface Alert {
  id: number;
  title: string;
  body: string;
  at: number;
}

/** Two weeks of mornings. If someone stops opening the app, it goes quiet by itself. */
const DAYS_AHEAD = 14;
const ICE_ID = 1;

/**
 * What the phone should have lined up right now. Goals and rewards stay out of the
 * words, because these show on a locked screen where anyone can read them.
 */
export function plannedAlerts(s: Pick<GameData, "goals" | "days" | "settings" | "rituals" | "isDemo">, today: DateKey, now: number): Alert[] {
  const alerts: Alert[] = [];
  const { name, morningBell, morningTime } = s.settings;
  if (morningBell && !s.isDemo && today) {
    const [h, m] = morningTime.split(":").map(Number);
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const date = addDays(today, i);
      const legs = i === 0 && s.days[date] ? s.days[date].legs.filter((l) => !l.doneAt) : scheduledLegs(s.goals, date);
      const at = fromKey(date).setHours(h, m, 0, 0);
      if (!legs.length || at <= now) continue;
      alerts.push({
        id: 100 + i,
        title: name ? `Morning, ${name}. Today's bet is on you` : "Today's bet is on you",
        body: legs.length === 1 ? "One small step is ready. Back yourself." : `${legs.length} small steps are ready. Back yourself.`,
        at,
      });
    }
  }
  const ritual = activeRitual(s.rituals);
  if (ritual?.stage === "freezing" && ritual.frozenAt && ritual.frozenAt + FREEZE_MS > now) {
    alerts.push({ id: ICE_ID, title: "Your ice should be ready", body: "Come and confirm your intention.", at: ritual.frozenAt + FREEZE_MS });
  }
  return alerts;
}
