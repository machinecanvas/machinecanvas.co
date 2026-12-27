"use client";

import { useEffect } from "react";
import { ask, sayWhy, useLive, usePeople } from "@/lib/live";
import { backedGoal, daysTo, dueDate, SAMPLE_BACKERS } from "@/lib/people";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";

/** Keeps their entry on the real list matching their phone, once they've asked to be on it. */
export function usePeopleSync() {
  const live = useLive();
  const { profile, hat, account, today } = useGame();
  const { odds } = useGameView();
  const token = account?.token;
  const onList = usePeople((s) => !!s.me?.listed);

  useEffect(() => {
    if (!live || !today) return;
    if (!token) usePeople.setState({ me: null, saveError: null });
    void usePeople.getState().load();
  }, [live, token, today]);

  const mine = odds.find((o) => o.goal.id === profile?.goalId);
  const entry = live && token && profile?.listed && mine
    ? JSON.stringify({
        goal: backedGoal(mine.goal).slice(0, 120), scares: profile.scares, why: profile.why, proof: profile.proof, help: profile.help, hat,
        rung: mine.price.rung, done: mine.done, left: mine.left, due: dueDate(mine.goal), paused: !!profile.paused, claim: profile.claim ?? null,
      })
    : null;
  useEffect(() => {
    if (!entry) return;
    // Ticking off a few steps in a row is one update.
    const wait = setTimeout(() => {
      ask("people/save", JSON.parse(entry)).then(() => usePeople.setState({ saveError: null }), (e) => usePeople.setState({ saveError: sayWhy(e) })).then(() => usePeople.getState().load());
    }, 800);
    return () => clearTimeout(wait);
  }, [entry]);

  const leaving = live && !!token && onList && !!today && !profile?.listed;
  useEffect(() => {
    if (leaving) ask("people/leave").then(() => usePeople.getState().load(), (e) => usePeople.setState({ saveError: sayWhy(e) }));
  }, [leaving]);
}

/** Who's behind you, in pounds. */
export function useBackers() {
  const live = useLive();
  const me = usePeople((s) => s.me);
  return live ? (me?.backers ?? []).map((b) => ({ name: b.name, amount: b.pence / 100 })) : SAMPLE_BACKERS;
}

/** The server holds the date once someone's been backed, so it wins. */
export function useDaysLeft(fallback: () => number, on: string) {
  const live = useLive();
  const due = usePeople((s) => s.me?.due);
  return live && due ? daysTo(due, on) : fallback();
}
