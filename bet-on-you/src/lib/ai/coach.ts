import type { DayLeg } from "../types";

export type CoachCue = "start" | "away" | "quiet" | "halfway" | "stuck" | "break" | "back" | "time";

/** Lines written for one session. The start line is never among them: it has to be instant. */
export type CoachScript = Record<Exclude<CoachCue, "start">, string[]>;

/** Built in, for the first line and whenever Claude isn't available. */
const LINES: Record<CoachCue, ((leg: DayLeg) => string)[]> = {
  start: [
    (l) => `You're live on "${l.title}". First move only, don't think past it.`,
    (l) => `Bet's running. ${l.tip}`,
  ],
  away: [
    () => "You wandered off there. No drama. Pick up where you were.",
    () => "Tab closed on me for a minute. Was that part of the job, or a dodge?",
  ],
  quiet: [
    () => "It's gone quiet. Deep in it, or drifting?",
    () => "Just checking in. Still on the leg?",
    () => "Haven't seen much from you. Want a smaller first step?",
  ],
  halfway: [() => "Halfway. The hard part was starting, and you did that."],
  stuck: [(l) => `Shrink it: ${l.starter} Two minutes, then decide.`],
  break: [() => "Take five. I'll hold your place."],
  back: [() => "Good, you're back. Next small move, go."],
  time: [() => "That's time. If it's done, land it. If not, add five and finish strong."],
};

export function coachLine(cue: CoachCue, leg: DayLeg, count = 0, script: CoachScript | null = null): string {
  const written = cue === "start" ? undefined : script?.[cue];
  if (written?.length) return written[count % written.length];
  const lines = LINES[cue];
  return lines[count % lines.length](leg);
}
