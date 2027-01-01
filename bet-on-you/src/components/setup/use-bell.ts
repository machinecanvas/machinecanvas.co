"use client";

import { useState } from "react";
import { askToNotify, isApp } from "@/lib/native";
import { useGame } from "@/lib/store";

/** The wake-up alert's switch. It only goes on if the phone or browser agrees. */
export function useBell() {
  const on = useGame((s) => s.settings.morningBell);
  const [note, setNote] = useState<string | null>(null);
  const set = async (next: boolean) => {
    setNote(null);
    if (next && !(await askToNotify().catch(() => false))) {
      return setNote(isApp() ? "Notifications are off for Bet On You. Turn them on in your phone's Settings, then try again." : "Your browser is blocking notifications for this site. Allow them, then try again.");
    }
    useGame.getState().updateSettings({ morningBell: next });
  };
  return { on, note, set };
}
