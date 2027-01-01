import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from "obscenity";
import { Refusal } from "./db";

const rude = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(com|co|uk|net|org|io|me|app|info|biz|link|xyz|shop|gg|ly)\b/i;
const EMAIL = /\S+@\S+\.\S+/;
const PHONE = /(?:\d[\s().-]?){9,}/;

/** Stops the obvious before it reaches the list. Reports catch what it can't. */
export function checkWords(texts: string[]) {
  for (const t of texts) {
    if (rude.hasMatch(t)) throw new Refusal("Some of those words can't go on the list. Try saying it another way.", 422);
    if (LINK.test(t) || EMAIL.test(t) || PHONE.test(t)) throw new Refusal("Leave out links, emails and phone numbers. Anyone can see the list.", 422);
  }
}
