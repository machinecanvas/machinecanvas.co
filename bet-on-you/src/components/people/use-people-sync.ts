"use client";

import { useEffect } from "react";
import { ask, sayWhy, useLive, usePeople } from "@/lib/live";
import { SAMPLE_BACKERS, type Check } from "@/lib/people";
import { useGame } from "@/lib/store";
import { useProfileGoal } from "@/lib/use-game-view";

/** Keeps their entry on the real list matching their phone, once they've asked to be on it. */
export function usePeopleSync() {
  const live = useLive();
  const { profile, hat, account, today } = useGame();
  const token = account?.token;
  const onList = usePeople((s) => !!s.me?.listed);

  useEffect(() => {
    if (!live || !today) return;
    if (!token) usePeople.setState({ me: null, saveError: null });
    void usePeople.getState().load();
  }, [live, token, today]);

  const mine = useProfileGoal();
  const entry = live && token && profile?.listed && profile.stage && mine
    ? JSON.stringify({
        goal: mine.goal.title.slice(0, 120), stage: profile.stage, scares: profile.scares, why: profile.why, proof: profile.proof, help: profile.help, hat,
        rung: mine.price.rung, done: mine.done, left: mine.left, paused: !!profile.paused, claim: profile.claim ? { proof: profile.claim.proof, on: profile.claim.on } : null,
      })
    : null;
  const tries = usePeople((s) => s.tries);
  useEffect(() => {
    if (!entry) return;
    // Ticking off a few steps in a row is one update.
    const wait = setTimeout(() => {
      ask("people/save", JSON.parse(entry)).then(() => usePeople.setState({ saveError: null }), (e) => usePeople.setState({ saveError: sayWhy(e) })).then(() => usePeople.getState().load());
    }, 800);
    return () => clearTimeout(wait);
  }, [entry, tries]);

  const leaving = live && !!token && onList && !!today && !profile?.listed;
  useEffect(() => {
    if (leaving) ask("people/leave").then(() => usePeople.getState().load(), (e) => usePeople.setState({ saveError: sayWhy(e) }));
  }, [leaving]);
}

/** The check on this stage's proof. Null until there's one going. */
export function useCheck(): Check | null {
  const live = useLive();
  const me = usePeople((s) => s.me);
  const profile = useGame((s) => s.profile);
  if (!profile?.claim) return null;
  return live ? (me?.stage === profile.stage?.n ? (me?.check ?? null) : null) : (profile.claim.check ?? null);
}

/** Who's behind this stage, in pounds. A new stage starts with nobody. */
export function useBackers() {
  const live = useLive();
  const me = usePeople((s) => s.me);
  const stage = useGame((s) => s.profile?.stage?.n);
  if (!live) return stage === 1 ? SAMPLE_BACKERS : [];
  return (me && me.stage === stage ? me.backers : []).map((b) => ({ name: b.name, amount: b.pence / 100 }));
}
