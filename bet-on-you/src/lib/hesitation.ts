export interface Signs {
  /** Since they said they were about to start, or since the last push. */
  waitedMs: number;
  /** How long since the microphone heard anything. Null when it's off. */
  quietMs: number | null;
  /** How far they've gone from where they were. Null when location is off. */
  movedM: number | null;
  /** Whether this step means leaving where they are. */
  out: boolean;
}

/** `gone` means they're out of the door and doing it. The rest are ways of not starting. */
export type Read = "gone" | "quiet" | "indoors" | "wandered" | "waiting" | null;

/** A best guess at whether someone is putting it off. */
export function readSigns({ waitedMs, quietMs, movedM, out }: Signs): Read {
  if (out && movedM !== null && movedM >= 60) return "gone";
  if (waitedMs < 45_000) return null;
  if (!out && movedM !== null && movedM >= 100) return "wandered";
  if (quietMs !== null && quietMs >= 45_000) return "quiet";
  if (out && movedM !== null && waitedMs >= 90_000) return "indoors";
  return waitedMs >= 120_000 ? "waiting" : null;
}

export const OPENERS: Record<Exclude<Read, "gone" | null>, string> = {
  quiet: "It's very quiet there.",
  indoors: "You haven't set off yet.",
  wandered: "You're heading away from it.",
  waiting: "Still not started?",
};

/** A first guess they can change with one tap. */
export const goesOut = (title: string) => /\b(run|run-walk|walk|jog|gym|swim|cycle|ride|outside|outdoors)\b/i.test(title);

export interface Fix { lat: number; lon: number; accuracy: number }

/** Metres between two fixes, less whatever the phone wasn't sure about. */
export function metresMoved(a: Fix, b: Fix): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return Math.max(0, 12_742_000 * Math.asin(Math.sqrt(h)) - Math.max(a.accuracy, b.accuracy));
}
