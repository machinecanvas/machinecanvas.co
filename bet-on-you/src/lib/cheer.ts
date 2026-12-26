/** Words for the person, built from what they've actually done rather than flattery. */

export function greeting(hour: number, name: string): string {
  const part = hour < 5 ? "Still up" : hour < 12 ? "Morning" : hour < 18 ? "Afternoon" : "Evening";
  return name ? `${part}, ${name}` : part;
}

export function cheer({ streak, landed, legs }: { streak: number; landed: number; legs: number }): string {
  if (streak >= 7) return `${streak} days in a row. This is just who you are now.`;
  if (streak >= 2) return `${streak} in a row. You're on a winning run.`;
  if (landed >= 1) return `You've won ${landed} ${landed === 1 ? "day" : "days"} already. You know how this goes.`;
  if (legs >= 1) return `${legs} ${legs === 1 ? "step" : "steps"} closer than when you started.`;
  return "Today is the first win. It starts with one small step.";
}
