"use client";

import { Geolocation } from "@capacitor/geolocation";
import { useCallback, useEffect, useRef, useState } from "react";
import { metresMoved, type Fix } from "@/lib/hesitation";

/** Indoors a phone can be this unsure. Anything vaguer tells us nothing. */
const VAGUE_M = 100;

/** How far they've gone since this was switched on. Held in memory only, never saved or sent. */
export function useMoved() {
  const [on, setOn] = useState(false);
  const [moved, setMoved] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);
  const stopWatch = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    run.current++;
    stopWatch.current?.();
    stopWatch.current = null;
    setOn(false);
    setMoved(null);
  }, []);

  const start = useCallback(async () => {
    const mine = ++run.current;
    const failed = () => {
      if (mine !== run.current) return;
      stop();
      setError("Couldn't get your location. Check your permissions. Your coach works without it.");
    };
    setError(null);
    setOn(true);
    let from: Fix | null = null;
    try {
      const id = await Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 30_000 }, (p, err) => {
        if (mine !== run.current) return;
        // Losing the signal for a moment is fine once we've had one.
        if (err || !p) return from ? undefined : failed();
        const fix = { lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy };
        if (fix.accuracy > VAGUE_M) return;
        from ??= fix;
        setMoved(metresMoved(from, fix));
      });
      const clear = () => void Geolocation.clearWatch({ id }).catch(() => {});
      // Switched off, or failed, while the permission question was up.
      if (mine === run.current) stopWatch.current = clear;
      else clear();
    } catch {
      failed();
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { on, moved, error, toggle: () => (on ? stop() : void start()) };
}
