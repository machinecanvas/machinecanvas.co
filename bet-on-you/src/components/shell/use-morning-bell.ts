"use client";

import { useEffect } from "react";
import { isApp } from "@/lib/native";
import { useGame } from "@/lib/store";

const BELL_KEY = "bet-on-you:bell";

/**
 * On the website, rings once a day while the tab is open. The iPhone app hands its
 * alerts to the phone instead, in `usePhoneSync`.
 */
export function useMorningBell() {
  const on = useGame((s) => s.settings.morningBell);
  const time = useGame((s) => s.settings.morningTime);

  useEffect(() => {
    if (!on || isApp() || typeof Notification === "undefined") return;
    const check = () => {
      const { today, days, rewards } = useGame.getState();
      const legs = days[today]?.legs ?? [];
      const now = new Date().toTimeString().slice(0, 5);
      if (Notification.permission !== "granted" || !legs.length || now < time || localStorage.getItem(BELL_KEY) === today) return;
      localStorage.setItem(BELL_KEY, today);
      if (legs.every((l) => l.doneAt)) return;
      try {
        new Notification("Today's bet is live", {
          body: `${legs.length} ${legs.length === 1 ? "leg" : "legs"}. Land them for: ${rewards.daily.name}.`,
          icon: "/icon.svg",
        });
      } catch {
        // Android Chrome only allows notifications from a service worker.
      }
    };
    check();
    const timer = setInterval(check, 30_000);
    return () => clearInterval(timer);
  }, [on, time]);
}
