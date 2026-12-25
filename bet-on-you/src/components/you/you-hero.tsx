"use client";

import { cheer, greeting } from "@/lib/cheer";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { useNow } from "@/lib/use-now";

/** The words the opening moment and the home screen share. */
export function useYou() {
  const name = useGame((s) => s.settings.name);
  const days = useGame((s) => s.days);
  const { active, streak, landed } = useGameView();
  const hour = new Date(useNow()).getHours();
  return {
    hello: greeting(hour, name),
    statements: active.map((g) => g.statement),
    line: cheer({
      streak,
      landed,
      legs: Object.values(days).reduce((n, d) => n + d.legs.filter((l) => l.doneAt).length, 0),
    }),
  };
}

/** The person first, then the bet. */
export function YouHero() {
  const { hello, statements, line } = useYou();
  return (
    <section className="mb-6">
      <h2 className="text-5xl leading-[0.95] font-black text-hot wrap-break-word sm:text-6xl">{statements[0]}</h2>
      <p className="mt-2 text-lg"><b>{hello}.</b> {line}</p>
    </section>
  );
}
