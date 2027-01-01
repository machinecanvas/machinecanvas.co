"use client";

import { isApp } from "@/lib/native";
import { useEffect, useRef, useState } from "react";

interface Recogniser {
  lang: string;
  continuous: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechWindow = { SpeechRecognition?: new () => Recogniser; webkitSpeechRecognition?: new () => Recogniser };

const getApi = () => {
  // The iPhone keyboard has its own microphone, and in-app speech recognition is unreliable.
  if (typeof window === "undefined" || isApp()) return undefined;
  const w = window as unknown as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Say it instead of typing it. Browsers without speech recognition report `supported: false`. */
export function useDictation(onText: (text: string) => void) {
  const live = useRef<Recogniser | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => live.current?.abort(), []);

  const toggle = () => {
    if (live.current) return live.current.stop();
    const Api = getApi();
    if (!Api) return;
    const r = new Api();
    r.lang = navigator.language;
    r.continuous = true;
    r.onresult = (e) => onText(Array.from(e.results, (x) => x[0].transcript.trim()).join(" "));
    r.onerror = (e) => {
      if (e.error === "aborted") return;
      setError(e.error === "not-allowed" ? "The microphone is blocked for this site. Allow it, or type your goal." : "Didn't catch that. Try again, or type it.");
    };
    r.onend = () => {
      live.current = null;
      setListening(false);
    };
    live.current = r;
    setError(null);
    setListening(true);
    r.start();
  };

  return { supported: !!getApi(), listening, error, toggle };
}
