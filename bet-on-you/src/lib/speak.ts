const BASE = process.env.NEXT_PUBLIC_VOICE_PATH ?? "/voice";

/** Where a line's recording lives. Change a line and it needs recording again: `speak.test.ts` says which. */
export const clipFor = (line: string) =>
  `${line.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48).replace(/-$/, "")}.mp3`;

/** One player for everything: once a tap has started it, phones let it carry on by itself. */
let player: HTMLAudioElement | null = null;

export function hush() {
  if (!player) return;
  player.onended = null;
  player.pause();
}

/** Plays the coach's recordings one after another, if they've turned the voice on. The words are always on screen too. */
export function speak(lines: string[], on: boolean) {
  hush();
  if (!on) return;
  const audio = (player ??= new Audio());
  const play = (i: number) => {
    if (i >= lines.length) return;
    audio.onended = () => play(i + 1);
    audio.src = `${BASE}/${clipFor(lines[i])}`;
    audio.play().catch(() => {});
  };
  play(0);
}
