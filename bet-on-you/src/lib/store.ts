import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { appStorage, isApp } from "./native";
import { buildPlan } from "./ai/mock-planner";
import type { GoalPlan, PlannedLeg } from "./ai/types";
import { addDays, toKey } from "./dates";
import { demoState } from "./demo";
import { accaFor, dayProgress, fillDays, rebuildDay, settleVouchers, type Days } from "./engine";
import { activeRitual, advance, type Ritual } from "./ritual";
import { REWARD_ICONS } from "./types";
import type { Account } from "./account";
import { addPounds, type Profile } from "./people";
import { levelFor, pointsFor, type HatId } from "./points";
import { extended, small, SMALL_MINUTES, tune, type Feel } from "./check-in";
import type { Excuse, Reward, DateKey, Goal, Rewards, Rules, Settings, Sign, Voucher } from "./types";

export const STORAGE_KEY = "bet-on-you";

export interface GameData {
  goals: Goal[];
  rewards: Rewards;
  rules: Rules;
  days: Days;
  vouchers: Voucher[];
  startDate: DateKey | null;
  settings: Settings;
  isDemo: boolean;
  /** The last day the morning line was shown on. */
  morningSeen: DateKey | null;
  /** The last day the opening moment was shown on. */
  openedOn: DateKey | null;
  rituals: Ritual[];
  /** How many daydreams were started on each day. */
  daydreams: Record<DateKey, number>;
  /** Newest first. */
  signs: Sign[];
  /** The last day the evidence was read back on. */
  readBackOn: DateKey | null;
  /** The real-world thing they've said they'll do. It waits until it's done or changed. */
  move: string | null;
  /** What Drip is wearing. */
  hat: HatId | null;
  /** The highest level already celebrated. */
  levelSeen: number;
  /** Days an AI plan was made, for the monthly limit. */
  aiPlans: DateKey[];
  /** Their ultimate goal, as other people would see it. */
  profile: Profile | null;
  /** What they've put behind each sample person, in pounds. The real list keeps its own on the server. */
  pledges: Record<string, number>;
  account: Account | null;
  /** The day their free trial began, when they placed their first goal. */
  trialStart: DateKey | null;
  /** The day of the last weekly check-in. */
  checkedInOn: DateKey | null;
  /** A line or two about each day, in their words. */
  notes: Record<DateKey, string>;
}

interface GameState extends GameData {
  /** Set once saved data has loaded. Empty until then, so nothing renders too early. */
  today: DateKey;
  /** A reward just won, waiting for its moment on screen. */
  win: Voucher | null;
  /** When they said they were about to start, until they do. Not saved. */
  arming: number | null;
  /** A goal just reached, waiting for its moment on screen. */
  finished: string | null;

  sync: () => void;
  placeGoal: (name: string, plan: GoalPlan, raw: string, months: number, opening: number, startsOn: DateKey, rewards: Rewards, rules: Rules) => void;
  updateStatement: (goalId: string, statement: string) => void;
  updateLegs: (goalId: string, legs: (PlannedLeg & { id?: string })[]) => void;
  archiveGoal: (goalId: string) => void;
  finishGoal: (goalId: string) => void;
  seeFinish: () => void;
  moreTime: (goalId: string) => void;
  checkIn: (feel: Feel, swap: string | null, excuse: Excuse | null) => void;
  smallDay: () => void;
  writeNote: (date: DateKey, text: string) => void;
  saveRewards: (rewards: Rewards, rules: Rules) => void;
  placeSlip: () => void;
  toggleLeg: (date: DateKey, legId: string) => void;
  collect: (voucherId: string) => void;
  dismissWin: () => void;
  arm: (since: number | null) => void;
  toggleNeed: (goalId: string, index: number) => void;
  countAiPlan: () => void;
  signUp: (name: string, email: string, token?: string) => void;
  /** Only for someone who has signed up. Their name changes everywhere it shows. */
  editAccount: (change: { name?: string; email?: string }) => void;
  forgetAccount: () => void;
  saveProfile: (profile: Profile) => void;
  pledge: (personId: string, pounds: number) => void;
  seeMorning: () => void;
  open: () => void;
  startRitual: (intention: string, why: string) => void;
  advanceRitual: () => void;
  dropRitual: () => void;
  daydream: () => void;
  addSign: (text: string) => void;
  removeSign: (id: string) => void;
  readBack: () => void;
  setMove: (move: string | null) => void;
  finishMove: () => void;
  wear: (hat: HatId | null) => void;
  seeLevel: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  loadDemo: () => void;
  reset: () => void;
}

export const DEFAULT_RULES: Rules = { dailyPct: 100, cashoutPct: 50, weeklyDays: 5, weeklyPartialDays: 3 };

export const emptyGame = (): GameData => ({
  goals: [],
  rewards: {
    daily: { name: "", icon: "gift" },
    cashout: { name: "", icon: "coffee" },
    weekly: { name: "", icon: "pizza" },
    weeklyPartial: { name: "", icon: "tv" },
  },
  rules: DEFAULT_RULES,
  days: {},
  vouchers: [],
  startDate: null,
  settings: { name: "", morningTime: "08:00", morningBell: false, coachVoice: false, tone: "cheeky", excuse: null, quiet: false, aiConsent: null },
  isDemo: false,
  morningSeen: null,
  openedOn: null,
  rituals: [],
  daydreams: {},
  signs: [],
  readBackOn: null,
  move: null,
  hat: null,
  levelSeen: 1,
  aiPlans: [],
  profile: null,
  pledges: {},
  account: null,
  trialStart: null,
  checkedInOn: null,
  notes: {},
});

const newId = () => Math.random().toString(36).slice(2, 10);

/** Each plan costs real money to write, so there's a fair limit. */
export const AI_PLANS_A_MONTH = 5;
export const aiPlansLeft = (s: Pick<GameData, "aiPlans">, today: DateKey) =>
  Math.max(0, AI_PLANS_A_MONTH - s.aiPlans.filter((d) => d > addDays(today, -30)).length);

/** Re-reads which rewards a day and its week have earned. */
function settled(s: GameData, date: DateKey, today: DateKey): Voucher[] {
  if (!s.startDate || date < s.startDate) return s.vouchers;
  return settleVouchers(
    s.vouchers,
    s.rewards,
    { date, progress: dayProgress(s.days[date], s.rules) },
    accaFor(s.days, s.goals, s.rules, s.startDate, date, today),
  );
}

/** Applies a goal change to today's slip as well as every day after it. */
function withGoals(s: GameState, goals: Goal[]): Partial<GameState> {
  if (!s.startDate || s.startDate > s.today) return { goals };
  const next = { ...s, goals, days: { ...s.days, [s.today]: rebuildDay(s.days[s.today], goals, s.today) } };
  return { goals, days: next.days, vouchers: settled(next, s.today, s.today) };
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...emptyGame(),
      today: "",
      win: null,
      arming: null,
      finished: null,

      sync: () => {
        const today = toKey(new Date());
        const { today: before, startDate, days, goals, trialStart, isDemo } = get();
        // Anyone who had a goal before there was a trial gets the full one.
        if (goals.length && !trialStart && !isDemo) set({ trialStart: today });
        if (startDate && startDate <= today && !days[today]) {
          set({ today, days: fillDays(days, goals, startDate, today) });
        } else if (before !== today) {
          set({ today });
        }
      },

      placeGoal: (name, plan, raw, months, opening, startsOn, rewards, rules) => {
        // Placing your own goal clears the demo out of the way first.
        const { isDemo, account, pledges } = get();
        const base = isDemo ? { ...emptyGame(), account, pledges } : get();
        const { today } = get();
        const goalId = newId();
        const goal: Goal = {
          id: goalId,
          title: plan.title,
          raw,
          statement: plan.statement,
          category: plan.category,
          startsOn,
          legs: plan.legs.map((l) => ({ ...l, id: newId(), goalId })),
          milestones: plan.milestones,
          road: plan.road,
          opening,
          needs: plan.needs.map((text) => ({ text, got: false })),
          months,
          archived: false,
        };
        const goals = [...base.goals, goal];
        const startDate = base.startDate && base.startDate < startsOn ? base.startDate : startsOn;
        set({ ...base, settings: { ...get().settings, name }, aiPlans: get().aiPlans, goals, rewards, rules, startDate, trialStart: base.trialStart ?? startsOn, isDemo: false, morningSeen: today, openedOn: today });
        if (startDate <= today) set((s) => ({ days: fillDays(s.days, goals, startDate, today) }));
        set((s) => withGoals(s, goals));
      },

      updateStatement: (goalId, statement) => set((s) => ({ goals: s.goals.map((g) => (g.id === goalId ? { ...g, statement } : g)) })),

      updateLegs: (goalId, legs) =>
        set((s) =>
          withGoals(s, s.goals.map((g) =>
            g.id === goalId ? { ...g, legs: legs.map((l) => ({ ...l, id: l.id ?? newId(), goalId })) } : g,
          )),
        ),

      archiveGoal: (goalId) =>
        set((s) => withGoals(s, s.goals.map((g) => (g.id === goalId ? { ...g, archived: true } : g)))),

      finishGoal: (goalId) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId);
          if (!goal || goal.archived) return s;
          return {
            ...withGoals(s, s.goals.map((g) => (g.id === goalId ? { ...g, archived: true, doneOn: s.today } : g))),
            finished: goalId,
            win: null,
            signs: [{ id: newId(), text: `I did it: ${goal.title}`, at: Date.now() }, ...s.signs],
          };
        }),
      seeFinish: () => set({ finished: null }),
      moreTime: (goalId) => set((s) => withGoals(s, s.goals.map((g) => (g.id === goalId ? extended(g, s.today) : g)))),

      checkIn: (feel, swap, excuse) =>
        set((s) => ({
          ...withGoals(s, s.goals.map((g) => (g.archived ? g : { ...g, legs: tune(g, feel, swap, s.today) }))),
          checkedInOn: s.today,
          settings: excuse ? { ...s.settings, excuse } : s.settings,
        })),
      smallDay: () =>
        set((s) => {
          const log = s.days[s.today];
          if (!log) return s;
          const legs = log.legs.map((l) => (l.doneAt ? l : { ...l, title: small(l.starter), minutes: SMALL_MINUTES }));
          return { days: { ...s.days, [s.today]: { ...log, legs } } };
        }),
      writeNote: (date, text) => set((s) => ({ notes: { ...s.notes, [date]: text } })),

      saveRewards: (rewards, rules) =>
        set((s) => ({ rewards, rules, vouchers: settled({ ...s, rewards, rules }, s.today, s.today) })),

      placeSlip: () =>
        set((s) => {
          const log = s.days[s.today];
          if (!log || log.placedAt) return s;
          return { days: { ...s.days, [s.today]: { ...log, placedAt: Date.now() } } };
        }),

      toggleLeg: (date, legId) =>
        set((s) => {
          const log = s.days[date];
          if (!log) return s;
          const now = Date.now();
          const legs = log.legs.map((l) => (l.legId === legId ? { ...l, doneAt: l.doneAt ? null : now } : l));
          const days = { ...s.days, [date]: { ...log, legs, placedAt: log.placedAt ?? now } };
          const vouchers = settled({ ...s, days }, date, s.today);
          const won = vouchers.filter((v) => !s.vouchers.some((old) => old.id === v.id));
          // The week outranks the day when both land on the same tick.
          const win = won.find((v) => v.tier === "weekly") ?? won[0] ?? null;
          return { days, vouchers, win };
        }),

      collect: (voucherId) =>
        set((s) => ({
          vouchers: s.vouchers.map((v) => (v.id === voucherId && !v.claimedAt ? { ...v, claimedAt: Date.now() } : v)),
        })),

      toggleNeed: (goalId, index) =>
        set((s) => ({ goals: s.goals.map((g) => (g.id === goalId ? { ...g, needs: g.needs?.map((n, i) => (i === index ? { ...n, got: !n.got } : n)) } : g)) })),
      countAiPlan: () => set((s) => ({ aiPlans: [...s.aiPlans.filter((d) => d > addDays(s.today, -30)), s.today] })),
      forgetAccount: () => set({ account: null }),
      signUp: (name, email, token) =>
        set((s) => ({ account: { name: name.trim(), email: email.trim(), on: s.today, token }, settings: { ...s.settings, name: s.isDemo ? s.settings.name : name.trim() } })),
      editAccount: (change) =>
        set((s) => (s.account ? { account: { ...s.account, ...change }, settings: { ...s.settings, name: s.isDemo ? s.settings.name : (change.name ?? s.settings.name) } } : {})),
      saveProfile: (profile) => set({ profile }),
      pledge: (personId, pounds) =>
        set((s) => ({ pledges: { ...s.pledges, [personId]: addPounds(s.pledges[personId] ?? 0, pounds) } })),
      arm: (arming) => set({ arming }),
      dismissWin: () => set({ win: null }),
      open: () => set((s) => ({ openedOn: s.today })),

      startRitual: (intention, why) =>
        set((s) =>
          activeRitual(s.rituals) ? s : {
            rituals: [{ id: newId(), intention, why, stage: "speak", startedAt: Date.now(), frozenAt: null, doneAt: null }, ...s.rituals],
          },
        ),
      advanceRitual: () =>
        set((s) => {
          const id = activeRitual(s.rituals)?.id;
          return { rituals: s.rituals.map((r) => (r.id === id ? advance(r, Date.now()) : r)) };
        }),
      dropRitual: () => set((s) => ({ rituals: s.rituals.filter((r) => r.stage === "done") })),

      daydream: () => set((s) => ({ daydreams: { ...s.daydreams, [s.today]: (s.daydreams[s.today] ?? 0) + 1 } })),
      addSign: (text) => set((s) => ({ signs: [{ id: newId(), text, at: Date.now() }, ...s.signs] })),
      removeSign: (id) => set((s) => ({ signs: s.signs.filter((x) => x.id !== id) })),
      setMove: (move) => set({ move }),
      // Something they did is the best evidence there is, so it goes in the journal.
      finishMove: () => set((s) => (s.move ? { move: null, signs: [{ id: newId(), text: `I did it: ${s.move}`, at: Date.now() }, ...s.signs] } : s)),
      wear: (hat) => set({ hat }),
      seeLevel: () => set((s) => ({ levelSeen: Math.max(s.levelSeen, levelFor(pointsFor(s, s.today)).level) })),
      readBack: () => set((s) => ({ readBackOn: s.today })),

      seeMorning: () => set((s) => ({ morningSeen: s.today })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      loadDemo: () => set((s) => {
        const demo = { ...emptyGame(), ...demoState(s.today) };
        return { ...demo, account: s.account, pledges: s.pledges, aiPlans: s.aiPlans, levelSeen: levelFor(pointsFor(demo, s.today)).level, hat: "party", settings: { ...demo.settings, aiConsent: s.settings.aiConsent } };
      }),
      reset: () => set({ ...emptyGame(), win: null, finished: null }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => (isApp() ? appStorage : localStorage)),
      version: 4,
      // Version 1 had no name, statements or rituals. Version 2 had three more reward icons. Version 3 had no coach style.
      migrate: (saved) => {
        const s = saved as GameData;
        const blank = emptyGame();
        const icon = <T extends Reward>(r: T): T => (REWARD_ICONS.includes(r.icon) ? r : { ...r, icon: "gift" });
        return {
          ...blank,
          ...s,
          rewards: { daily: icon(s.rewards.daily), cashout: icon(s.rewards.cashout), weekly: icon(s.rewards.weekly), weeklyPartial: icon(s.rewards.weeklyPartial) },
          vouchers: s.vouchers.map(icon),
          settings: { ...blank.settings, ...s.settings },
          goals: s.goals.map((g) => ({ ...g, statement: g.statement ?? buildPlan({ goal: g.raw, minutesPerDay: 30, daysPerWeek: 5 }).statement })),
        };
      },
      // Loaded by hand in AppProvider, after the server-rendered page has hydrated.
      skipHydration: true,
      partialize: ({ goals, rewards, rules, days, vouchers, startDate, settings, isDemo, morningSeen, openedOn, rituals, daydreams, signs, readBackOn, move, hat, levelSeen, aiPlans, profile, pledges, account, trialStart, checkedInOn, notes }): GameData => ({
        goals, rewards, rules, days, vouchers, startDate, settings, isDemo, morningSeen, openedOn, rituals, daydreams, signs, readBackOn, move, hat, levelSeen, aiPlans, profile, pledges, account, trialStart, checkedInOn, notes,
      }),
    },
  ),
);
