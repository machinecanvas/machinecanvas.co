export type CoachCue = "hello" | "arm" | "start" | "away" | "quiet" | "halfway" | "stuck" | "break" | "back" | "time" | "more";

/** Built in: the coach never waits on a server, and costs nothing to run. Every line is recorded, so none can name their goal. */
export const COACH_LINES: Record<CoachCue, string[]> = {
  hello: ["G'day, I'm your coach. Let's get you over the line."],
  arm: ["Right. I'm watching the clock."],
  start: ["You're live. First move only, don't think past it."],
  away: [
    "You wandered off there. No drama. Pick up where you were.",
    "You left me for a minute. Was that part of the job, or a dodge?",
  ],
  quiet: [
    "It's gone quiet. Deep in it, or drifting?",
    "Just checking in. Still on the leg?",
    "Haven't seen much from you. Want a smaller first step?",
  ],
  halfway: ["Halfway. The hard part was starting, and you did that."],
  stuck: ["Shrink it. Do just the first bit. Two minutes, then decide."],
  break: ["Take five. I'll hold your place."],
  back: ["Good, you're back. Next small move, go."],
  time: ["That's time. If it's done, land it. If not, add five and finish strong."],
  more: ["Five more. Finish strong."],
};

export function coachLine(cue: CoachCue, count = 0): string {
  const lines = COACH_LINES[cue];
  return lines[count % lines.length];
}
