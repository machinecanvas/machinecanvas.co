import type { Excuse, Tone } from "./types";

export const TONES: { value: Tone; label: string }[] = [
  { value: "kind", label: "Kind" },
  { value: "cheeky", label: "Cheeky" },
  { value: "tough", label: "Tough love" },
];

export const EXCUSES: { value: Excuse; label: string }[] = [
  { value: "phone", label: "My phone" },
  { value: "tired", label: "I'm tired" },
  { value: "lost", label: "Not knowing where to start" },
  { value: "money", label: "Money" },
  { value: "fear", label: "Scared I'll fail" },
];

/** Only lines that can be traced to where they were said or written. */
export const QUOTES: { text: string; by: string }[] = [
  { text: "If your dreams do not scare you, they are not big enough.", by: "Ellen Johnson Sirleaf" },
  { text: "Our doubts are traitors, and make us lose the good we oft might win, by fearing to attempt.", by: "Shakespeare" },
  { text: "You must do the thing you think you cannot do.", by: "Eleanor Roosevelt" },
  { text: "Fortune favours the bold.", by: "Virgil" },
  { text: "A journey of a thousand miles begins with a single step.", by: "Lao Tzu" },
];

const FOR_EXCUSE: Record<Excuse, string> = {
  phone: "Is it the phone again? Put it face down and move.",
  tired: "Tired is allowed. Do two minutes tired, then decide.",
  lost: "You don't need the whole plan. You need the first move.",
  money: "Money can wait a minute. Start with the bit that costs nothing.",
  fear: "Scared means it matters. Do it scared.",
};

const LINES: Record<Tone, string[]> = {
  kind: ["You've got this. One small move, right now.", "No rush and no judgement. Just stand up and begin.", "The version of you who did it is only two minutes away."],
  cheeky: ["Oi. Your dream's not going to chase itself.", "Up you get. You can argue with me afterwards.", "The sofa has had plenty of your time. My turn."],
  tough: ["Enough thinking. Move.", "You said you wanted this. Prove it in the next ten seconds.", "Nobody is coming to do this for you. Get up."],
};

const quoted = (q: (typeof QUOTES)[number]) => `"${q.text}" ${q.by}`;

/** Every push there is, for checking each has been recorded. */
export const KICKS = [...Object.values(FOR_EXCUSE), ...Object.values(LINES).flat(), ...QUOTES.map(quoted)];

/** The nth push: something for them first, then a quote, turn about. */
export function kick(n: number, tone: Tone, excuse: Excuse | null): string {
  if (n % 2) {
    return quoted(QUOTES[((n - 1) / 2) % QUOTES.length]);
  }
  const own = [...(excuse ? [FOR_EXCUSE[excuse]] : []), ...LINES[tone]];
  return own[(n / 2) % own.length];
}

export const WAKE_AGAIN: Record<Tone, string> = {
  kind: "Still cosy? Your day's ready when you are",
  cheeky: "Still in bed? Your bet isn't",
  tough: "Feet on the floor. Now",
};
