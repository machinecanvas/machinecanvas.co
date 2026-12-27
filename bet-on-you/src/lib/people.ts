import { priceFor, type Price } from "./odds";
import type { HatId } from "./points";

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
  claim?: { proof: string; at: number };
}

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
}

export const AMOUNTS = [2, 5, 10, 20, 50];

const person = (id: string, name: string, goal: string, hat: HatId | null, chance: number, done: number, left: number, pot: number, backers: number, scares: string, why: string, proof: string, help: string): Person =>
  ({ id, name, goal, hat, price: priceFor(chance), done, left, pot, backers, scares, why, proof, help });

/** Made-up people, so the list can be tried before there are any real ones. The screen says so. */
export const SAMPLE_PEOPLE: Person[] = [
  person("s1", "Priya", "Open my own bakery", "crown", 0.67, 212, 28, 640, 41, "Leaving a wage I can count on", "My nan taught me to bake and always said I should", "The shop door open, with my name over it", "A proper oven"),
  person("s2", "Marcus", "Swim the English Channel", "shades", 0.2, 96, 310, 415, 33, "Being out there in the dark", "I couldn't swim at all until I was thirty", "The official crossing certificate", "The support boat"),
  person("s3", "Ewa", "Speak English at my daughter's wedding", "party", 0.5, 140, 52, 230, 27, "Freezing in front of everyone", "I want her to hear it from me", "The video of my speech", "More lessons, and a very good hat"),
  person("s4", "Dean", "Run a marathon at sixty", "cap", 0.33, 118, 134, 890, 72, "Being last, with everyone gone home", "I promised my boys I'd finish one", "My finish time and a photo at the line", "A family holiday"),
  person("s5", "Aisha", "Qualify as a pilot", "phones", 0.11, 44, 402, 180, 14, "The exams, and the bill", "I used to watch the planes from my bedroom", "My licence", "Flying hours"),
  person("s6", "Tom", "Play one gig in front of 200 people", "top", 0.57, 75, 19, 95, 12, "Forgetting every word", "I stopped singing when I was fifteen", "The ticket count and a clip", "A decent microphone"),
  person("s7", "Grace", "Write and finish my first novel", "bobble", 0.09, 21, 344, 40, 6, "That it won't be any good", "I've been starting it for twenty years", "The finished book in my hand", "Time off work to write"),
];

export type Order = "near" | "backed" | "outsiders";
export const ORDERS: { value: Order; label: string }[] = [{ value: "near", label: "Nearly there" }, { value: "backed", label: "Most backed" }, { value: "outsiders", label: "Outsiders" }];

export function inOrder(people: Person[], order: Order): Person[] {
  const by: Record<Order, (p: Person) => number> = { near: (p) => p.left, backed: (p) => -p.pot, outsiders: (p) => p.price.rung };
  return [...people].sort((a, b) => by[order](a) - by[order](b));
}

/** Sample backers for your own profile, once it's on the list. */
export const SAMPLE_BACKERS = [{ name: "Priya", amount: 20 }, { name: "Dean", amount: 10 }, { name: "Ewa", amount: 5 }, { name: "Marcus", amount: 50 }];
export const SAMPLE_POT = SAMPLE_BACKERS.reduce((n, b) => n + b.amount, 0);

/** Adds what this person has put behind them. */
export const withPledge = (p: Person, pledge = 0): Person => (pledge ? { ...p, pot: p.pot + pledge, backers: p.backers + 1 } : p);

export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;
export const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
