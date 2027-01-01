/** Local calendar day, `YYYY-MM-DD`. Always local time, never UTC. */
export type DateKey = string;

export type Effort = 1 | 2 | 3;

/** A recurring task. Each scheduled day it becomes one leg on the slip. */
export interface Leg {
  id: string;
  goalId: string;
  title: string;
  minutes: number;
  effort: Effort;
  /** Weekdays it runs on, 0 = Sunday. */
  days: number[];
  tip: string;
  /** A two-minute version, offered when someone is stuck. */
  starter: string;
  /** Which stretch of the road it belongs to, 0 to 3. Without one it runs throughout. */
  phase?: number;
}

export interface Goal {
  id: string;
  title: string;
  raw: string;
  /** The goal said as if it's already true: "I'm a runner". */
  statement: string;
  category: string;
  startsOn: DateKey;
  legs: Leg[];
  /** The first four weeks. */
  milestones: string[];
  /** The big stops after that. Goals placed before this existed have none. */
  road?: string[];
  /** What it takes: kit, money, people, know-how. */
  needs?: { text: string; got: boolean }[];
  /** How long they've given it. */
  months?: number;
  /** The chance their answers gave them on day one, from 0 to 1. */
  opening?: number;
  archived: boolean;
  /** The day they reached it. */
  doneOn?: DateKey;
}

/** A leg as it stood on one day, so later edits never rewrite history. */
export interface DayLeg {
  legId: string;
  goalId: string;
  title: string;
  minutes: number;
  effort: Effort;
  tip: string;
  starter: string;
  doneAt: number | null;
}

export interface DayLog {
  date: DateKey;
  legs: DayLeg[];
  placedAt: number | null;
}

export type Tier = "daily" | "cashout" | "weekly" | "weeklyPartial";

export const REWARD_ICONS = [
  "pizza", "game", "tv", "coffee", "cake", "bath", "shop", "music", "gift",
] as const;
export type RewardIconName = (typeof REWARD_ICONS)[number];

export interface Reward {
  name: string;
  icon: RewardIconName;
}

/** Daily and weekly are required. The smaller tiers may be left blank. */
export type Rewards = Record<Tier, Reward>;

export interface Rules {
  /** Share of the day's legs that lands the day, in percent. */
  dailyPct: number;
  /** Share of the day's legs that unlocks the smaller daily reward. */
  cashoutPct: number;
  weeklyDays: number;
  weeklyPartialDays: number;
}

export interface Voucher {
  /** `tier:date`, so the same reward can never be issued twice. */
  id: string;
  tier: Tier;
  name: string;
  icon: RewardIconName;
  earnedOn: DateKey;
  claimedAt: number | null;
}

/** A small piece of evidence that things are moving their way. */
export interface Sign {
  id: string;
  text: string;
  at: number;
}

/** How the coach talks to them. */
export type Tone = "kind" | "cheeky" | "tough";
/** What usually gets in their way. */
export type Excuse = "phone" | "tired" | "lost" | "money" | "fear";

export interface Settings {
  name: string;
  morningTime: string;
  morningBell: boolean;
  coachVoice: boolean;
  tone: Tone;
  excuse: Excuse | null;
  /** Sounds off. */
  quiet: boolean;
  /** Whether Claude may be sent goals and tasks. Null until they've been asked. */
  aiConsent: boolean | null;
}
