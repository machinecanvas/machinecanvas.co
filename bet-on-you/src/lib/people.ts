import { addDays, diffDays } from "./dates";
import { priceAt, priceFor, type Price } from "./odds";
import type { HatId } from "./points";
import type { DateKey } from "./types";

/** One stretch of a big goal, with a pot of its own. */
export interface Stage {
  n: number;
  /** What they'll have done by the end of it. */
  target: string;
  startsOn: DateKey;
}
export interface DoneStage {
  n: number;
  target: string;
  /** In pounds. Only they see it. */
  won?: number;
}

/** How the admin's look at their photos is going. */
export interface Check {
  /** Goes in the photo, so an old one or somebody else's won't do. */
  code: string;
  state: "waiting" | "yes" | "no";
  /** What the admin says is missing. */
  note: string | null;
  /** Where to email the photos. Samples have nowhere. */
  to: string | null;
}

// No 0, O, 1, I or L, as it gets copied out by hand.
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const proofCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), (n) => CODE_LETTERS[n % CODE_LETTERS.length]).join("");

/** What someone says about their ultimate goal. The goal itself, its odds and its steps come from their plan. */
export interface Profile {
  goalId: string;
  /** Profiles from before there were stages have none until they set one. */
  stage?: Stage;
  /** The stages they finished. */
  past?: DoneStage[];
  /** What scares them about it. */
  scares: string;
  why: string;
  /** How everyone will know they've done it. */
  proof: string;
  /** What the money would do. */
  help: string;
  /** Whether they want to be on the list. Off until they choose it. */
  listed: boolean;
  /** What they showed when they said this stage was done. */
  claim?: { proof: string; on: DateKey; /** Samples only. On the real list the server holds it. */ check?: Check };
  /** They've used this stage's one pause. */
  paused?: boolean;
}

/* ---------- The clock ---------- */

// Stripe holds money for 90 days at most in the UK. A stage, its pause and running late come to 81, which leaves 9 to check the proof.
export const STAGE_DAYS = 60;
export const PAUSE_DAYS = 14;
/** Finish within this many days of the date and you still get half. */
export const LATE_DAYS = 7;

/** The last day for all of the money. */
export const stageDue = (startsOn: DateKey, paused = false): DateKey => addDays(startsOn, STAGE_DAYS + (paused ? PAUSE_DAYS : 0));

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
  stage: number;
  target: string;
  past?: DoneStage[];
  hat: HatId | null;
  price: Price;
  done: number;
  left: number;
  /** This stage's pot, in pounds. */
  pot: number;
  backers: number;
  /** Days to the end of this stage. Below nought is late. */
  daysLeft: number;
  /** Their proof, once they say this stage is done. */
  claim?: string;
  /** Whether it's been checked. Left out when there was no money, so no need. */
  check?: Check["state"];
}

/* ---------- The real list, as the server sends it ---------- */

export interface ListedPerson extends Pick<Profile, Answer> {
  id: string;
  name: string;
  goal: string;
  stage: number;
  target: string;
  past: DoneStage[];
  hat: HatId | null;
  rung: number;
  done: number;
  left: number;
  due: DateKey;
  claim: { proof: string; on: DateKey; check: Check["state"] | null } | null;
  pence: number;
  backers: number;
  /** What the person looking has put behind this stage. */
  mine: number;
}
export interface PeopleAnswer {
  people: ListedPerson[];
  /** Null for someone with no account. */
  me: { listed: boolean; hidden: boolean; stage: number | null; check: Check | null; backers: { name: string; pence: number }[] } | null;
}

export const fromList = ({ rung, due, claim, pence, ...p }: ListedPerson, today: DateKey): Person =>
  ({ ...p, price: priceAt(rung), pot: pence / 100, daysLeft: daysTo(due, claim?.on ?? today), claim: claim?.proof, check: claim?.check ?? undefined });

export const REPORT_REASONS = [
  { value: "rude", label: "Rude or hateful" },
  { value: "fake", label: "Fake or a scam" },
  { value: "danger", label: "Dangerous" },
  { value: "other", label: "Something else" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

/** The quick picks. Anything between the two limits can be typed in. */
export const AMOUNTS = [2, 5, 10, 20, 50];
// Under £2, card fees eat too much of it. Stripe stops a penny short of a million.
export const LEAST = 2;
export const MOST = 999_999;

/** Reads an amount as someone types it: "£1,250.50" or "5". Null if it isn't money or is out of range. */
export function readPounds(text: string): number | null {
  const t = text.replace(/[£,\s]/g, "");
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(t)) return null;
  const n = Number(t);
  return n >= LEAST && n <= MOST ? n : null;
}

/** Adds money without stray fractions of a penny. */
export const addPounds = (a: number, b: number) => Math.round((a + b) * 100) / 100;

const person = (id: string, name: string, goal: string, stage: number, target: string, hat: HatId | null, chance: number, done: number, left: number, pot: number, backers: number, daysLeft: number, scares: string, why: string, proof: string, help: string): Person =>
  ({ id, name, goal, stage, target, hat, price: priceFor(chance), done, left, pot, backers, daysLeft, scares, why, proof, help });

/** Made-up people, so the list can be tried before there are any real ones. The screen says so. */
export const SAMPLE_PEOPLE: Person[] = [
  person("s1", "Priya", "Open my own bakery", 4, "Get the keys to the shop", "crown", 0.67, 212, 28, 640, 41, 43, "Leaving a wage I can count on", "My nan taught me to bake and always said I should", "The shop door open, with my name over it", "A proper oven"),
  person("s2", "Marcus", "Swim the English Channel", 2, "Swim five miles in the sea", "shades", 0.2, 96, 310, 415, 33, 51, "Being out there in the dark", "I couldn't swim at all until I was thirty", "The official crossing certificate", "The support boat"),
  person("s3", "Ewa", "Speak English at my daughter's wedding", 3, "Say my whole speech without notes", "party", 0.5, 140, 52, 230, 27, 38, "Freezing in front of everyone", "I want her to hear it from me", "The video of my speech", "More lessons, and a very good hat"),
  person("s4", "Dean", "Run a marathon at sixty", 3, "Finish a half marathon", "cap", 0.33, 118, 134, 890, 72, 26, "Being last, with everyone gone home", "I promised my boys I'd finish one", "My finish time and a photo at the line", "A family holiday"),
  person("s5", "Aisha", "Qualify as a pilot", 1, "Pass my first two exams", "phones", 0.11, 44, 402, 180, 14, 57, "The exams, and the bill", "I used to watch the planes from my bedroom", "My licence", "Flying hours"),
  person("s6", "Tom", "Play one gig in front of 200 people", 2, "Play the gig", "top", 0.57, 75, 19, 95, 12, 12, "Forgetting every word", "I stopped singing when I was fifteen", "The ticket count and a clip", "A decent microphone"),
  person("s7", "Grace", "Write and finish my first novel", 1, "Finish the first ten chapters", "bobble", 0.09, 21, 344, 40, 6, -3, "That it won't be any good", "I've been starting it for twenty years", "The finished book in my hand", "Time off work to write"),
];

SAMPLE_PEOPLE[3].past = [{ n: 1, target: "Run 5k without stopping" }, { n: 2, target: "Run 10k in the rain" }];

export type Order = "near" | "backed" | "outsiders";
export const ORDERS: { value: Order; label: string }[] = [{ value: "near", label: "Nearly there" }, { value: "backed", label: "Most backed" }, { value: "outsiders", label: "Outsiders" }];

export function inOrder(people: Person[], order: Order): Person[] {
  const by: Record<Order, (p: Person) => number> = { near: (p) => p.left, backed: (p) => -p.pot, outsiders: (p) => p.price.rung };
  return [...people].sort((a, b) => by[order](a) - by[order](b));
}

/** How it ends, one of each. Samples too. */
export const SAMPLE_FINISHED: { name: string; goal: string; pot: number; ending: Ending }[] = [
  { name: "Leah", goal: "Walk 20 miles in a day", pot: 320, ending: "full" },
  { name: "Owen", goal: "Get the shed walls up", pot: 150, ending: "half" },
  { name: "Nina", goal: "Pass my driving theory", pot: 60, ending: "gone" },
];

/** Sample backers for your own profile, once it's on the list. */
export const SAMPLE_BACKERS = [{ name: "Priya", amount: 20 }, { name: "Dean", amount: 10 }, { name: "Ewa", amount: 5 }, { name: "Marcus", amount: 50 }];
export const SAMPLE_POT = SAMPLE_BACKERS.reduce((n, b) => n + b.amount, 0);

/** Files away the stage that's over and opens the next one, with an empty pot. */
export function nextStage(p: Profile, target: string, startsOn: DateKey, won: number): Profile {
  const past = p.stage && p.claim ? [...(p.past ?? []), { n: p.stage.n, target: p.stage.target, won }] : p.past;
  return { ...p, past, stage: { n: (p.stage?.n ?? 0) + 1, target, startsOn }, claim: undefined, paused: undefined };
}

/** Adds what this person has put behind them. */
export const withPledge = (p: Person, pledge = 0): Person => (pledge ? { ...p, pot: addPounds(p.pot, pledge), backers: p.backers + 1 } : p);

export const pounds = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
