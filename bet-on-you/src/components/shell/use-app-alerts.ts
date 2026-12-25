"use client";

import { useEffect } from "react";
import { plannedAlerts } from "@/lib/alerts";
import { isApp, setAlerts } from "@/lib/native";
import { useGame } from "@/lib/store";

/** Keeps the phone's waiting notifications in step with the game. */
export function useAppAlerts() {
  useEffect(() => {
    if (!isApp()) return;
    let timer: ReturnType<typeof setTimeout>;
    let last = "";
    let queue = Promise.resolve();
    const update = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const s = useGame.getState();
        const alerts = plannedAlerts(s, s.today, Date.now());
        const key = JSON.stringify(alerts);
        if (!s.today || key === last) return;
        last = key;
        // One at a time, or two updates could cancel each other's alerts.
        queue = queue.then(() => setAlerts(alerts)).catch(() => { last = ""; });
      }, 300);
    };
    update();
    const stop = useGame.subscribe(update);
    return () => { clearTimeout(timer); stop(); };
  }, []);
}
