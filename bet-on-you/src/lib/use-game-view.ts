"use client";

import { useMemo } from "react";
import { accaFor, bestStreak, currentStreak, dayProgress, dayStatus, formRating } from "./engine";
import { oddsFor } from "./odds";
import { levelFor, pointsFor } from "./points";
import { useGame } from "./store";

/** The goal on their profile, with its odds. It stays there once it's reached, so the pot can still be claimed. */
export function useProfileGoal() {
  const { goals, days, rules, today, profile } = useGame();
  return useMemo(() => {
    const goal = goals.find((g) => g.id === profile?.goalId && (!g.archived || g.doneOn));
    return goal && today ? oddsFor(goal, days, rules, today) : undefined;
  }, [goals, days, rules, today, profile?.goalId]);
}

/** Everything the screens read, worked out from saved data in one place. */
export function useGameView() {
  const { goals, days, rules, rewards, vouchers, startDate, today, rituals, daydreams, signs } = useGame();
  return useMemo(() => {
    const active = goals.filter((g) => !g.archived);
    const form = formRating(days, rules, today, today);
    const odds = today ? active.map((g) => oddsFor(g, days, rules, today)) : [];
    const points = pointsFor({ days, rules, rituals, daydreams, signs }, today);
    return {
      points,
      level: levelFor(points),
      today,
      active,
      rewards,
      rules,
      log: days[today],
      progress: dayProgress(days[today], rules),
      acca: startDate && startDate <= today ? accaFor(days, goals, rules, startDate, today, today) : null,
      streak: currentStreak(days, rules, today),
      best: bestStreak(days, rules, today),
      landed: Object.keys(days).filter((d) => dayStatus(days[d], rules, d, today) === "won").length,
      form,
      /** One price per goal, in the order they were placed. */
      odds,
      ready: vouchers.filter((v) => !v.claimedAt),
    };
  }, [goals, days, rules, rewards, vouchers, startDate, today, rituals, daydreams, signs]);
}
