"use client";

import { MapPin, MapPinOff } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Choice } from "@/components/choice";
import { Drip } from "@/components/drip/drip";
import { Button } from "@/components/ui/button";
import { goesOut, OPENERS, readSigns } from "@/lib/hesitation";
import { kick } from "@/lib/kicks";
import { buzz } from "@/lib/native";
import { useGame } from "@/lib/store";
import type { DayLeg } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Toggle } from "./toggle";
import { useMoved } from "./use-moved";

/** The gap between meaning to and doing it. Watches for dithering, and gives them a push. */
export function GetGoing({ leg, listening, lastHeard, line, onSay, onStart, onCancel }: {
  leg: DayLeg;
  listening: boolean;
  /** When the microphone last picked something up. */
  lastHeard: React.RefObject<number>;
  /** What the coach last said. */
  line: string;
  onSay: (text: string) => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  const hat = useGame((s) => s.hat);
  const [place, setPlace] = useState<"here" | "out">(goesOut(leg.title) ? "out" : "here");
  const [waited, setWaited] = useState(0);
  const [pushes, setPushes] = useState(0);
  const location = useMoved();
  const since = useRef(0);

  const look = useEffectEvent((began: number) => {
    const t = Date.now();
    setWaited(t - began);
    const read = readSigns({
      waitedMs: t - since.current,
      quietMs: listening ? t - Math.max(lastHeard.current, since.current) : null,
      movedM: location.moved,
      out: place === "out",
    });
    if (!read) return;
    if (read === "gone") return onStart();
    since.current = t;
    const { tone, excuse } = useGame.getState().settings;
    buzz("win");
    onSay(`${OPENERS[read]} ${kick(pushes, tone, excuse)}`);
    setPushes((n) => n + 1);
  });

  useEffect(() => {
    const began = Date.now();
    window.scrollTo({ top: 0 });
    since.current = began;
    useGame.getState().arm(began);
    const timer = setInterval(() => look(began), 500);
    return () => {
      clearInterval(timer);
      useGame.getState().arm(null);
    };
  }, []);

  const s = Math.floor(waited / 1000);
  return (
    <section className="panel p-5 sm:p-7" aria-label="Get going">
      <Drip mood={pushes ? "wow" : "happy"} hat={hat} className="float-right w-24 sm:w-32" />
      <p className="font-bold">Not started for {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</p>
      <h2 className="mt-3 mb-5 text-4xl sm:text-5xl">{leg.title}</h2>
      <p role="status" aria-label="Coach" className={cn("clear-both rounded-2xl p-4 text-xl leading-snug font-bold", pushes ? "bg-pop" : "bg-felt-raised")}>{line}</p>
      <p className="mt-5 text-sm text-chalk-dim">Your first move</p>
      <p className="text-2xl leading-tight font-bold">{leg.starter}</p>
      <div className="mt-6 grid gap-3">
        <Button size="lg" onClick={onStart}>I&apos;ve started</Button>
        <Button size="lg" variant="ghost" onClick={onCancel}>Not now</Button>
      </div>
      <p className="mt-6 mb-2 font-bold">Where does this one happen?</p>
      <Choice label="Where" value={place} onChange={setPlace} options={[{ value: "here", label: "Right here" }, { value: "out", label: "Out the door" }]} />
      <div className="mt-4 flex items-center gap-3">
        <Toggle on={location.on} onClick={location.toggle} label="Location" icons={[MapPin, MapPinOff]} className="w-24 shrink-0" />
        <p className="text-sm text-chalk-dim" role="status">
          {!location.on ? "Turn it on and your coach can tell if you've set off." : location.moved === null ? "Finding you…" : place === "out" ? "Set off and your timer starts by itself." : "If you wander off, you'll hear about it."}
        </p>
      </div>
      {location.error && <p className="mt-3 text-destructive" role="alert">{location.error}</p>}
      <p className="mt-3 text-sm text-chalk-dim">Your location stays on this device and is forgotten when you start. Keep this screen open, or the coach can&apos;t listen.</p>
    </section>
  );
}
