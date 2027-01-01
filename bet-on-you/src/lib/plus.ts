import { diffDays } from "./dates";
import type { DateKey } from "./types";

export const TRIAL_DAYS = 14;

/** Days of the free trial still to go, counting today. 0 means it's over. */
export const trialLeft = (start: DateKey, today: DateKey) => Math.min(TRIAL_DAYS, Math.max(0, TRIAL_DAYS - diffDays(start, today)));

/** The App Store's own price replaces these once it's on sale. */
export const PRICES = [
  { id: "year", name: "Yearly", price: "£12.99", note: "Best value. About £1.08 a month." },
  { id: "month", name: "Monthly", price: "£1.99", note: "Stop whenever you like." },
  { id: "forever", name: "Pay once", price: "£29.99", note: "Yours for good. No subscription." },
] as const;

export const FREE = ["Look at everyone's goals, no sign-up needed", "Back anyone, with a quick sign-up", "Finish your goal and claim money that's waiting for you", "Look back at your goal, wins and evidence"];
export const PAID = ["As many dreams as you like, with up to 5 AI plans a month", "Your daily steps, diary and wake-up list", "The coach's kicks, live odds and rewards", "Drip, points, levels and every hat"];
