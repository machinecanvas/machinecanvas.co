import { addDays, fromKey } from "./dates";
import { scheduledLegs } from "./engine";
import { kick, WAKE_AGAIN } from "./kicks";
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
/** The second ring, for anyone still under the covers. */
const AGAIN_MS = 20 * 60_000;
/** One last chance, only for the next few days: it moves along each time the app is opened. */
const EVENING = 19;
const EVENINGS_AHEAD = 3;
/** Minutes after "I'm about to start". They reach a phone that's been locked or put down. */
const PUSHES = [3, 8, 15];

/**
 * What the phone should have lined up right now. Goals and rewards stay out of the
 * words, because these show on a locked screen where anyone can read them.
 */
export function plannedAlerts(s: Pick<GameData, "goals" | "days" | "settings" | "rituals" | "isDemo"> & { arming?: number | null }, today: DateKey, now: number): Alert[] {
  const alerts: Alert[] = [];
  const { name, morningBell, morningTime, tone, excuse } = s.settings;
  if (morningBell && !s.isDemo && today) {
    const [h, m] = morningTime.split(":").map(Number);
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const date = addDays(today, i);
      const legs = i === 0 && s.days[date] ? s.days[date].legs.filter((l) => !l.doneAt) : scheduledLegs(s.goals, date);
      const at = fromKey(date).setHours(h, m, 0, 0);
      if (!legs.length) continue;
      const evening = fromKey(date).setHours(EVENING, 0, 0, 0);
      if (i < EVENINGS_AHEAD && evening > now && evening > at + AGAIN_MS) alerts.push({ id: 300 + i, title: "There's still time today", body: legs.length === 1 ? "One small step left. Two minutes gets you going." : `${legs.length} small steps left. Doing one still counts.`, at: evening });
      const up = i === 0 && !!s.days[date] && (!!s.days[date].placedAt || s.days[date].legs.some((l) => l.doneAt));
      if (!up && at + AGAIN_MS > now) alerts.push({ id: 200 + i, title: WAKE_AGAIN[tone], body: kick(i, tone, excuse), at: at + AGAIN_MS });
      if (at <= now) continue;
      alerts.push({
        id: 100 + i,
        title: name ? `Morning, ${name}. Today's bet is on you` : "Today's bet is on you",
        body: legs.length === 1 ? "One small step is ready. Back yourself." : `${legs.length} small steps are ready. Back yourself.`,
        at,
      });
    }
  }
  if (s.arming && !s.isDemo) {
    PUSHES.forEach((min, i) => {
      const at = s.arming! + min * 60_000;
      if (at > now) alerts.push({ id: 50 + i, title: "You said you were starting", body: kick(i, tone, excuse), at });
    });
  }
  const ritual = activeRitual(s.rituals);
  if (ritual?.stage === "freezing" && ritual.frozenAt && ritual.frozenAt + FREEZE_MS > now) {
    alerts.push({ id: ICE_ID, title: "Your ice should be ready", body: "Come and confirm your intention.", at: ritual.frozenAt + FREEZE_MS });
  }
  return alerts;
}
