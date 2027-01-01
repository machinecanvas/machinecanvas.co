"use client";

import { useEffect } from "react";
import { plannedAlerts } from "@/lib/alerts";
import { isApp, setAlerts, setWidget } from "@/lib/native";
import { useGame } from "@/lib/store";
import { widgetDays } from "@/lib/widget";

/** Runs `send` when its value changes, one at a time so two updates can't overtake each other. */
function sender<T>(send: (value: T) => Promise<unknown>) {
  let last = "";
  let queue: Promise<unknown> = Promise.resolve();
  return (value: T) => {
    const key = JSON.stringify(value);
    if (key === last) return;
    last = key;
    queue = queue.then(() => send(value)).catch(() => { last = ""; });
  };
}

/** Keeps the phone's waiting notifications and home screen widget in step with the game. */
export function usePhoneSync() {
  useEffect(() => {
    if (!isApp()) return;
    const alerts = sender(setAlerts);
    const widget = sender(setWidget);
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const s = useGame.getState();
        if (!s.today) return;
        alerts(plannedAlerts(s, s.today, Date.now()));
        widget(widgetDays(s, s.today));
      }, 300);
    };
    update();
    const stop = useGame.subscribe(update);
    return () => { clearTimeout(timer); stop(); };
  }, []);
}
