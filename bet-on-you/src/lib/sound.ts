/** Small sounds made on the spot, so there are no files to load. */
let on = true;
let ctx: AudioContext | null = null;

export const setSound = (value: boolean) => { on = value; };

/** Notes as [pitch in Hz, start in seconds, length in seconds]. */
const TUNES = {
  tap: [[520, 0, 0.07]],
  win: [[660, 0, 0.09], [990, 0.07, 0.16]],
  fanfare: [[523, 0, 0.14], [659, 0.11, 0.14], [784, 0.22, 0.14], [1047, 0.33, 0.4]],
} as const;

export function play(tune: keyof typeof TUNES) {
  if (!on || typeof AudioContext === "undefined") return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    for (const [pitch, at, length] of TUNES[tune]) {
      const start = ctx.currentTime + at;
      const note = ctx.createOscillator();
      const volume = ctx.createGain();
      note.type = "triangle";
      note.frequency.setValueAtTime(pitch * 0.9, start);
      note.frequency.exponentialRampToValueAtTime(pitch, start + 0.03);
      volume.gain.setValueAtTime(0.18, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + length);
      note.connect(volume).connect(ctx.destination);
      note.start(start);
      note.stop(start + length);
    }
  } catch {
    // No sound is fine. The game carries on.
  }
}
