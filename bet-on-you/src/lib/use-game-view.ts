"use client";

import { useMemo } from "react";
import { addDays } from "./dates";
import { accaFor, bestStreak, currentStreak, dayProgress, dayStatus, formRating, priceFor } from "./engine";
import { levelFor, pointsFor } from "./points";
import { useGame } from "./store";

/** Everything the screens read, worked out from saved data in one place. */
export function useGameView() {
  const { goals, days, rules, rewards, vouchers, startDate, today, rituals, daydreams, signs } = useGame();
  return useMemo(() => {
    const active = goals.filter((g) => !g.archived);
    const form = formRating(days, rules, today, today);
    const price = priceFor(form);
    // Compared with last night's close, so it moves as today's legs land.
    const y = addDays(today || "2026-01-01", -1);
    const yesterdayPrice = days[y] ? priceFor(formRating(days, rules, y, y)) : priceFor(35);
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
      price,
      yesterdayPrice,
      ready: vouchers.filter((v) => !v.claimedAt),
    };
  }, [goals, days, rules, rewards, vouchers, startDate, today, rituals, daydreams, signs]);
}
