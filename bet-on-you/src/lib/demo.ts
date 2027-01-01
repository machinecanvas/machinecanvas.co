import { buildPlan } from "./ai/mock-planner";
import { addDays, diffDays, fromKey } from "./dates";
import { accaFor, dayProgress, fillDays, settleVouchers } from "./engine";
import type { GameData } from "./store";
import type { DateKey, Goal, Rewards, Rules, Voucher } from "./types";

/** Legs missed on each day so far, oldest first. Mostly good, never perfect. */
const MISSED = [2, 1, 0, 2, 0, 3, 0, 0, 1, 0, 0];

/** Someone eleven days in: a wobbly start, then finding form. */
export function demoState(today: DateKey): Partial<GameData> {
  const startDate = addDays(today, -MISSED.length);
  const raw = "I want to run a 5k without stopping";
  const plan = buildPlan({ goal: raw, minutesPerDay: 45, daysPerWeek: 7, level: "strong" });
  const goals: Goal[] = [{
    id: "demo", title: plan.title, raw, statement: plan.statement, category: plan.category, startsOn: startDate,
    legs: plan.legs.map((l, i) => ({ ...l, id: `demo-${i}`, goalId: "demo" })),
    milestones: plan.milestones, road: plan.road, needs: plan.needs.map((text, i) => ({ text, got: i < 2 })), months: 3, opening: 0.14, archived: false,
  }];
  const rewards: Rewards = {
    daily: { name: "An hour of gaming", icon: "game" },
    cashout: { name: "Fancy coffee", icon: "coffee" },
    weekly: { name: "Friday takeaway", icon: "pizza" },
    weeklyPartial: { name: "Film night", icon: "tv" },
  };
  const rules: Rules = { dailyPct: 100, cashoutPct: 50, weeklyDays: 5, weeklyPartialDays: 3 };

  const days = fillDays({}, goals, startDate, today);
  let vouchers: Voucher[] = [];
  for (let d = startDate; d < today; d = addDays(d, 1)) {
    const noon = fromKey(d).getTime();
    const log = days[d];
    const landed = log.legs.length - MISSED[diffDays(startDate, d)];
    days[d] = { ...log, placedAt: noon - 4 * 3_600_000, legs: log.legs.map((l, i) => ({ ...l, doneAt: i < landed ? noon + i * 3_600_000 : null })) };
    vouchers = settleVouchers(vouchers, rewards, { date: d, progress: dayProgress(days[d], rules) }, accaFor(days, goals, rules, startDate, d, d));
  }
  const yesterday = addDays(today, -1);
  vouchers = vouchers.map((v) => (v.earnedOn < yesterday ? { ...v, claimedAt: fromKey(v.earnedOn).getTime() + 7 * 3_600_000 } : v));
  const sealed = fromKey(startDate).getTime();
  return {
    goals, rewards, rules, days, vouchers, startDate, trialStart: addDays(today, -4), isDemo: true, morningSeen: today,
    settings: { name: "Alex", morningTime: "08:00", morningBell: false, coachVoice: false, tone: "cheeky", excuse: null, quiet: false, aiConsent: null },
    rituals: [{ id: "demo", intention: plan.statement, why: "To feel strong and keep up with my kids", stage: "done", startedAt: sealed, frozenAt: sealed, doneAt: sealed + 6 * 3_600_000 }],
    profile: { goalId: "demo", stage: { n: 1, target: "Run 3k without stopping", startsOn: addDays(today, -20) }, scares: "Being the slow one everybody waits for", why: "I want to keep up with my kids", proof: "My parkrun time, with my name on it", help: "Proper running shoes and a day out for all of us", listed: true },
    daydreams: { [today]: 1, [yesterday]: 3 },
    signs: [
      { id: "demo-1", text: "Climbed the station stairs without stopping", at: fromKey(yesterday).getTime() + 5 * 3_600_000 },
      { id: "demo-2", text: "A friend asked if I fancied a run on Sunday", at: fromKey(yesterday).getTime() },
      { id: "demo-3", text: "Running shoes were in the sale", at: fromKey(addDays(today, -2)).getTime() },
    ],
  };
}
