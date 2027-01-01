import { create } from "zustand";
import type { PeopleAnswer } from "./people";
import { useGame } from "./store";

/** Whether this build has a server with accounts behind it. Without one, People runs on samples. */
export const LIVE = process.env.NEXT_PUBLIC_ACCOUNTS === "1";
const API = process.env.NEXT_PUBLIC_API_URL ?? "";

/** The demo is always samples, even in a live build. */
export const useLive = () => useGame((s) => LIVE && !s.isDemo);
/** Whether they'd be asked to sign up before doing something with other people. */
export const useSignedUp = () => useGame((s) => (LIVE ? s.isDemo || !!s.account?.token : !!s.account));

/** Asks the server. Anything that goes wrong comes back as a sentence that can be shown. */
export async function ask<T = unknown>(path: string, body: unknown = {}): Promise<T> {
  // Read before anything else, so signing out straight after still sends it.
  const token = useGame.getState().account?.token;
  const res = await fetch(`${API}/api/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  }).catch(() => { throw new Error("Can't reach Bet On You. Check your connection and try again."); });
  const answer = await res.json().catch(() => null);
  if (res.status === 401 && token && useGame.getState().account?.token === token) useGame.getState().forgetAccount();
  if (!res.ok || !answer) throw new Error(answer?.error ?? "Something went wrong at our end. Try again in a minute.");
  return answer;
}

export const sayWhy = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");

interface PeopleState extends Partial<PeopleAnswer> {
  error: string | null;
  /** Why their own entry couldn't be updated. */
  saveError: string | null;
  load: () => Promise<void>;
  /** Counts up to send their entry again. */
  tries: number;
  again: () => void;
}

/** The list as last fetched. Not saved: other people's details don't stay on the phone. */
export const usePeople = create<PeopleState>()((set) => ({
  error: null,
  saveError: null,
  tries: 0,
  again: () => set((s) => ({ tries: s.tries + 1, saveError: null })),
  load: async () => {
    const asker = useGame.getState().account?.token;
    try {
      const answer = await ask<PeopleAnswer>("people/list");
      // Whoever asked may have signed in or out while it was on its way.
      if (useGame.getState().account?.token === asker) set({ ...answer, error: null });
    } catch (e) {
      set({ error: sayWhy(e) });
    }
  },
}));
