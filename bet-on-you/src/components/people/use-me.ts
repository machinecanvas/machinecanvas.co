"use client";

import { firstName } from "@/lib/account";
import { addPounds, backedGoal, daysTo, dueDate, type Person } from "@/lib/people";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { useBackers, useDaysLeft } from "./use-people-sync";

/** You, as the list would show you. Null until the profile is filled in. */
export function useMe(): Person | null {
  const { profile, settings, hat } = useGame();
  const { odds, today } = useGameView();
  const backers = useBackers();
  const mine = odds.find((o) => o.goal.id === profile?.goalId);
  const on = profile?.claim?.on ?? today;
  const daysLeft = useDaysLeft(() => (mine ? daysTo(dueDate(mine.goal, profile?.paused), on) : 0), on);
  if (!profile || !mine) return null;
  const { scares, why, proof, help } = profile;
  const behind = profile.listed ? backers : [];
  return { id: "me", name: firstName(settings.name) || "You", goal: backedGoal(mine.goal), hat, price: mine.price, done: mine.done, left: mine.left, pot: behind.reduce((n, b) => addPounds(n, b.amount), 0), backers: behind.length, daysLeft, scares, why, proof, help };
}
