"use client";

import { firstName } from "@/lib/account";
import { backedGoal, daysTo, dueDate, SAMPLE_BACKERS, SAMPLE_POT, type Person } from "@/lib/people";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";

/** You, as the list would show you. Null until the profile is filled in. */
export function useMe(): Person | null {
  const { profile, settings, hat } = useGame();
  const { odds, today } = useGameView();
  const mine = odds.find((o) => o.goal.id === profile?.goalId);
  if (!profile || !mine) return null;
  const { scares, why, proof, help } = profile;
  return { id: "me", name: firstName(settings.name) || "You", goal: backedGoal(mine.goal), hat, price: mine.price, done: mine.done, left: mine.left, pot: profile.listed ? SAMPLE_POT : 0, backers: profile.listed ? SAMPLE_BACKERS.length : 0, daysLeft: daysTo(dueDate(mine.goal, profile.paused), profile.claim?.on ?? today), scares, why, proof, help };
}
