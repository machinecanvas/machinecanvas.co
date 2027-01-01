"use client";

import { Lock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HATS } from "@/lib/points";
import { buzz } from "@/lib/native";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";
import { Drip } from "./drip";

export function Wardrobe() {
  const { level } = useGameView();
  const hat = useGame((s) => s.hat);
  const wear = useGame((s) => s.wear);
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Dress Drip</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-2xl p-5 sm:max-w-md">
        <DialogTitle className="text-4xl">Drip&apos;s wardrobe</DialogTitle>
        <DialogDescription className="text-base">Every level wins something new to wear.</DialogDescription>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[{ id: null, name: "Just Drip", level: 1 }, ...HATS].map((h) => {
            const locked = h.level > level.level;
            const on = h.id === hat;
            return (
              <button
                key={h.name}
                type="button"
                disabled={locked}
                aria-pressed={on}
                onClick={() => { wear(h.id); buzz("win"); }}
                className={cn("grid justify-items-center gap-1 rounded-xl border-4 p-3 font-bold", on ? "border-slip bg-ice" : "border-rail bg-felt", !locked && "active:translate-y-0.5")}
              >
                <Drip still hat={h.id} mood={on ? "cheer" : "happy"} className={cn("w-20", locked && "opacity-35")} />
                {h.name}
                <span className="flex items-center gap-1 text-sm font-normal text-chalk-dim">{locked ? <><Lock className="size-3.5" aria-hidden />Level {h.level}</> : on ? "Wearing it" : "Won"}</span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
