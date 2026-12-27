import { addDays, diffDays } from "./dates";
import { priceAt, priceFor, type Price } from "./odds";
import type { HatId } from "./points";
import { stopDay } from "./road";
import type { DateKey, Goal } from "./types";

/** What someone says about their ultimate goal. The goal itself, its odds and its steps come from their plan. */
export interface Profile {
  goalId: string;
  /** What scares them about it. */
  scares: string;
  why: string;
  /** How everyone will know they've done it. */
  proof: string;
  /** What the money would do. */
  help: string;
  /** Whether they want to be on the list. Off until they choose it. */
  listed: boolean;
  /** What they showed when they said they'd done it. */
  claim?: { proof: string; on: DateKey };
  /** They've used their one pause. */
  paused?: boolean;
}

/* ---------- The clock ---------- */

/** Finish within this many days of the date and you still get half. */
export const LATE_DAYS = 91;
export const PAUSE_DAYS = 30;
/** Money is never held for a goal longer than this. */
const LONGEST_MONTHS = 12;

/** The last day for all of the money. */
export function dueDate(goal: Pick<Goal, "startsOn" | "months">, paused = false): DateKey {
  return addDays(goal.startsOn, stopDay(3, Math.min(goal.months ?? 12, LONGEST_MONTHS)) - 1 + (paused ? PAUSE_DAYS : 0));
}

/** What people are backing. On a two-year road that's the stop at the end of year one. */
export const backedGoal = (goal: Pick<Goal, "title" | "months" | "road">) => ((goal.months ?? 12) > LONGEST_MONTHS && goal.road?.[1]) || goal.title;

export type Ending = "full" | "half" | "gone";
export const endingFor = (daysLeft: number): Ending => (daysLeft >= 0 ? "full" : daysLeft >= -LATE_DAYS ? "half" : "gone");
export const daysTo = (due: DateKey, on: DateKey) => diffDays(on, due);

/** Who gets what, in pounds. Anything they don't get goes to the good cause. */
export function split(pot: number, ending: Ending) {
  // An odd penny goes to the person who did the work.
  const theirs = ending === "full" ? pot : ending === "half" ? Math.ceil(Math.round(pot * 100) / 2) / 100 : 0;
  return { theirs, cause: addPounds(pot, -theirs) };
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
export function clock(daysLeft: number, pot: number): string {
  const { theirs } = split(pot, endingFor(daysLeft));
  if (daysLeft >= 0) return `${daysLeft ? `${days(daysLeft)} left` : "Last day"} for ${pot ? `the full ${pounds(pot)}` : "all of the money"}`;
  if (daysLeft >= -LATE_DAYS) return `Running late. ${days(daysLeft + LATE_DAYS)} left for ${pot ? pounds(theirs) : "half"}`;
  return pot ? `Time's up. ${pounds(pot)} went to a good cause` : "Time's up";
}

/* ---------- People ---------- */

export type Answer = "scares" | "why" | "proof" | "help";
export const PROFILE_QUESTIONS: { key: Answer; ask: string; hint: string }[] = [
  { key: "scares", ask: "What scares you about it?", hint: "I've never run further than the bus stop" },
  { key: "why", ask: "Why does it matter to you?", hint: "I want my kids to see me finish something" },
  { key: "proof", ask: "How will everyone know you've done it?", hint: "My official finish time and a photo at the line" },
  { key: "help", ask: "What would you do with the money?", hint: "Pay my race entry and take the kids away" },
];
export const profileReady = (p: Pick<Profile, Answer>) => PROFILE_QUESTIONS.every(({ key }) => p[key].trim().length >= 3);

export interface Person extends Pick<Profile, Answer> {
  id: string;
  name: string;
  goal: string;
  hat: HatId | null;
  price: Price;
  done: number;
  left: number;
  /** In pounds. */
  pot: number;
  backers: number;
  /** Days to their end date. Below nought is late. */
  daysLeft: number;
  /** Their proof, once they say they've done it. */
  claim?: string;
}

/* ---------- The real list, as the server sends it ---------- */

export interface ListedPerson extends Pick<Profile, Answer> {
  id: string;
  name: string;
  goal: string;
  hat: HatId | null;
  rung: number;
  done: number;
  left: number;
  due: DateKey;
  claim: { proof: string; on: DateKey } | null;
  pence: number;
  backers: number;
  /** What the person looking has put behind them. */
  mine: number;
}
export interface PeopleAnswer {
  people: ListedPerson[];
  /** Null for someone with no account. */
  me: { listed: boolean; hidden: boolean; due: DateKey | null; backers: { name: string; pence: number }[] } | null;
}

export const fromList = ({ rung, due, claim, pence, ...p }: ListedPerson, today: DateKey): Person =>
  ({ ...p, price: priceAt(rung), pot: pence / 100, daysLeft: daysTo(due, claim?.on ?? today), claim: claim?.proof });

export const REPORT_REASONS = [
  { value: "rude", label: "Rude or hateful" },
  { value: "fake", label: "Fake or a scam" },
  { value: "danger", label: "Dangerous" },
  { value: "other", label: "Something else" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

/** The quick picks. Anything from a penny to a million can be typed in. */
export const AMOUNTS = [2, 5, 10, 20, 50];
export const LEAST = 0.01;
export const MOST = 1_000_000;

/** Reads an amount as someone types it: "£1,250.50", "5" or ".01". Null if it isn't money or is out of range. */
export function readPounds(text: string): number | null {
  const t = text.replace(/[£,\s]/g, "");
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(t)) return null;
  const n = Number(t);
  return n >= LEAST && n <= MOST ? n : null;
}

/** Adds money without stray fractions of a penny. */
export const addPounds = (a: number, b: number) => Math.round((a + b) * 100) / 100;

const person = (id: string, name: string, goal: string, hat: HatId | null, chance: number, done: number, left: number, pot: number, backers: number, daysLeft: number, scares: string, why: string, proof: string, help: string): Person =>
  ({ id, name, goal, hat, price: priceFor(chance), done, left, pot, backers, daysLeft, scares, why, proof, help });

/** Made-up people, so the list can be tried before there are any real ones. The screen says so. */
export const SAMPLE_PEOPLE: Person[] = [
  person("s1", "Priya", "Open my own bakery", "crown", 0.67, 212, 28, 640, 41, 43, "Leaving a wage I can count on", "My nan taught me to bake and always said I should", "The shop door open, with my name over it", "A proper oven"),
  person("s2", "Marcus", "Swim the English Channel", "shades", 0.2, 96, 310, 415, 33, 210, "Being out there in the dark", "I couldn't swim at all until I was thirty", "The official crossing certificate", "The support boat"),
  person("s3", "Ewa", "Speak English at my daughter's wedding", "party", 0.5, 140, 52, 230, 27, 60, "Freezing in front of everyone", "I want her to hear it from me", "The video of my speech", "More lessons, and a very good hat"),
  person("s4", "Dean", "Run a marathon at sixty", "cap", 0.33, 118, 134, 890, 72, 140, "Being last, with everyone gone home", "I promised my boys I'd finish one", "My finish time and a photo at the line", "A family holiday"),
  person("s5", "Aisha", "Qualify as a pilot", "phones", 0.11, 44, 402, 180, 14, 300, "The exams, and the bill", "I used to watch the planes from my bedroom", "My licence", "Flying hours"),
  person("s6", "Tom", "Play one gig in front of 200 people", "top", 0.57, 75, 19, 95, 12, 12, "Forgetting every word", "I stopped singing when I was fifteen", "The ticket count and a clip", "A decent microphone"),
  person("s7", "Grace", "Write and finish my first novel", "bobble", 0.09, 21, 344, 40, 6, -20, "That it won't be any good", "I've been starting it for twenty years", "The finished book in my hand", "Time off work to write"),
];

export type Order = "near" | "backed" | "outsiders";
export const ORDERS: { value: Order; label: string }[] = [{ value: "near", label: "Nearly there" }, { value: "backed", label: "Most backed" }, { value: "outsiders", label: "Outsiders" }];

export function inOrder(people: Person[], order: Order): Person[] {
  const by: Record<Order, (p: Person) => number> = { near: (p) => p.left, backed: (p) => -p.pot, outsiders: (p) => p.price.rung };
  return [...people].sort((a, b) => by[order](a) - by[order](b));
}

/** How it ends, one of each. Samples too. */
export const SAMPLE_FINISHED: { name: string; goal: string; pot: number; ending: Ending }[] = [
  { name: "Leah", goal: "Climb Kilimanjaro", pot: 320, ending: "full" },
  { name: "Owen", goal: "Build my own shed", pot: 150, ending: "half" },
  { name: "Nina", goal: "Learn to drive", pot: 60, ending: "gone" },
];

/** Sample backers for your own profile, once it's on the list. */
export const SAMPLE_BACKERS = [{ name: "Priya", amount: 20 }, { name: "Dean", amount: 10 }, { name: "Ewa", amount: 5 }, { name: "Marcus", amount: 50 }];
export const SAMPLE_POT = SAMPLE_BACKERS.reduce((n, b) => n + b.amount, 0);

/** Adds what this person has put behind them. */
export const withPledge = (p: Person, pledge = 0): Person => (pledge ? { ...p, pot: addPounds(p.pot, pledge), backers: p.backers + 1 } : p);

export const pounds = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
