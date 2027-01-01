"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { FinishOverlay } from "@/components/goal/finish-goal";
import { WinOverlay } from "@/components/payouts/win-overlay";
import { LevelUp } from "@/components/drip/level-up";
import { Opening } from "@/components/you/opening";
import { PEOPLE } from "@/lib/edition";
import { setSound } from "@/lib/sound";
import { STORAGE_KEY, useGame } from "@/lib/store";
import { usePeopleSync } from "@/components/people/use-people-sync";
import { usePhoneSync } from "./use-phone-sync";
import { useMorningBell } from "./use-morning-bell";

function PeopleSync() {
  usePeopleSync();
  return null;
}

/** Loads the saved game, keeps "today" right past midnight, and keeps tabs in step. */
export function AppProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const { sync } = useGame.getState();
    void Promise.resolve(useGame.persist.rehydrate()).then(sync);

    const onVisible = () => document.visibilityState === "visible" && sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) void useGame.persist.rehydrate();
    };
    const timer = setInterval(sync, 30_000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("storage", onStorage);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const quiet = useGame((s) => s.settings.quiet);
  useEffect(() => setSound(!quiet), [quiet]);

  useMorningBell();
  usePhoneSync();

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <WinOverlay />
      <FinishOverlay />
      <LevelUp />
      <Opening />
      {PEOPLE && <PeopleSync />}
    </MotionConfig>
  );
}
