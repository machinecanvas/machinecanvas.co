"use client";

import { Choice } from "@/components/choice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { coachLine } from "@/lib/ai/coach";
import { EXCUSES, TONES } from "@/lib/kicks";
import { isApp } from "@/lib/native";
import { speak } from "@/lib/speak";
import { useGame } from "@/lib/store";
import { useBell } from "./use-bell";

/** When they get up, and whether to ring. */
export function WakeUp() {
  const time = useGame((s) => s.settings.morningTime);
  const update = useGame((s) => s.updateSettings);
  const bell = useBell();
  return (
    <div className="grid gap-3 panel p-4">
      <Label htmlFor="wake" className="flex flex-wrap items-center gap-3 text-base font-bold">I get up at <Input id="wake" type="time" value={time} onChange={(e) => e.target.value && update({ morningTime: e.target.value })} className="w-40" /></Label>
      <Label htmlFor="bell" className="flex min-h-11 items-center gap-3 text-base font-bold"><Switch id="bell" checked={bell.on} onCheckedChange={bell.set} /> Send me my list when I wake up</Label>
      <p className="text-sm text-chalk-dim">{isApp() ? "If you haven't opened it 20 minutes later, we'll nudge you once more, and again at 7pm if there's still something to do. They're notifications, so silent mode and Sleep can mute them." : "On the website this rings only while Bet On You is open in a tab."}</p>
      {bell.note && <p className="text-destructive" role="alert">{bell.note}</p>}
    </div>
  );
}

/** How the coach should talk to them. */
export function CoachStyle() {
  const { tone, excuse, coachVoice } = useGame((s) => s.settings);
  const update = useGame((s) => s.updateSettings);
  return (
    <div className="grid gap-6">
      <div>
        <p className="mb-2 font-bold">What usually stops you achieving your goals?</p>
        <Choice label="What usually stops you achieving your goals" value={excuse ?? ""} onChange={(v) => v && update({ excuse: v })} options={EXCUSES} />
      </div>
      <div>
        <p className="mb-2 font-bold">How should your coach talk to you?</p>
        <Choice label="Coach style" value={tone} onChange={(v) => update({ tone: v })} options={TONES} />
        <Label htmlFor="coach-voice" className="mt-4 flex min-h-11 items-center gap-3 text-base font-bold">
          <Switch id="coach-voice" checked={coachVoice} onCheckedChange={(on) => { update({ coachVoice: on }); speak([coachLine("hello")], on); }} /> Say it out loud when I go live
        </Label>
      </div>
    </div>
  );
}
