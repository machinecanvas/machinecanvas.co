"use client";

import Link from "next/link";
import { useState } from "react";
import { Drip } from "@/components/drip/drip";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { buzz } from "@/lib/native";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";

/** Ways to touch it, for when nothing comes to mind. */
const IDEAS = ["Go and stand in the place", "Hold or try the real thing", "Make one small part of it", "Tell someone about it out loud", "Clear a space for it at home"];

export function MakeMove() {
  const move = useGame((s) => s.move);
  const { setMove, finishMove } = useGame.getState();
  const { log } = useGameView();
  const [text, setText] = useState("");
  const [did, setDid] = useState(false);
  const left = log?.legs.filter((l) => !l.doneAt) ?? [];
  const ready = text.trim().length >= 3;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
      <section className="panel-slip p-5 text-slip-ink sm:p-8">
        {move ? (
          <div role="status">
            <h1 className="text-5xl font-black sm:text-6xl">Go and do it</h1>
            <p className="mt-5 rounded-lg bg-slip-shade p-4 font-heading text-4xl leading-none font-extrabold text-steel wrap-break-word">{move}</p>
            <p className="mt-4 text-lg">Put the phone down. Use your hands, your feet, your voice. This is you shaping it.</p>
            <Button variant="paper" size="lg" className="mt-5 w-full" onClick={() => { finishMove(); setDid(true); setText(""); buzz("win"); }}>I&apos;ve done it</Button>
            <Button variant="ghost" className="mt-2 w-full hover:bg-slip-shade hover:text-slip-ink" onClick={() => { setText(move); setMove(null); }}>Change it</Button>
          </div>
        ) : did ? (
          <div role="status">
            <Drip mood="cheer" className="float-right w-24" />
            <h1 className="text-5xl font-black sm:text-6xl">You moved it</h1>
            <p className="mt-3 text-lg">That was real, and it&apos;s in your evidence now.</p>
            <Link href="/evidence" className={cn(buttonVariants({ variant: "paper", size: "lg" }), "mt-5 w-full")}>See your evidence</Link>
            <Button variant="ghost" className="mt-2 w-full hover:bg-slip-shade hover:text-slip-ink" onClick={() => setDid(false)}>Make another move</Button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (!ready) return; setMove(text.trim()); window.scrollTo({ top: 0 }); }}>
            <Drip className="float-right w-24" />
            <h1 className="text-5xl font-black sm:text-6xl">Make your move</h1>
            <p className="mt-3 text-lg">This is the part people skip, and it matters most. The world you can touch is where it turns up, so go and touch it.</p>
            <Label htmlFor="move" className="mt-5 mb-1 block text-base font-bold">What one real thing will you do today?</Label>
            <p id="move-help" className="mb-2 text-slip-dim">Something physical, however small.</p>
            <Textarea id="move" aria-describedby="move-help" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} className="min-h-20 bg-felt text-xl text-chalk" />
            <div className="mt-3 flex flex-wrap gap-2">
              {IDEAS.map((idea) => <Button key={idea} type="button" variant="ghost" className="bg-slip-shade hover:bg-steel hover:text-chalk" onClick={() => setText(idea)}>{idea}</Button>)}
            </div>
            <Button type="submit" variant="paper" size="lg" className="mt-4 w-full" disabled={!ready}>I&apos;ll do it</Button>
          </form>
        )}
      </section>

      <section className="panel p-5">
        <h2 className="text-3xl">{left.length ? "Still to do today" : "Today's steps"}</h2>
        {left.length ? (
          <ul className="mt-2 grid gap-1 text-lg">{left.map((l) => <li key={l.legId} className="wrap-break-word">{l.title}</li>)}</ul>
        ) : (
          <p className="mt-2 text-chalk-dim">{log?.legs.length ? "Every one is done. Anything more is a bonus." : "It's a rest day. One small move still counts."}</p>
        )}
        {left.length > 0 && <Link href="/" className={buttonVariants({ className: "mt-4" })}>Take today&apos;s steps</Link>}
      </section>
    </div>
  );
}
