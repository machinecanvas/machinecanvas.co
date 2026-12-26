/** Says it out loud, if they've turned the coach's voice on. */
export function speak(text: string, on: boolean) {
  if (!on || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}
