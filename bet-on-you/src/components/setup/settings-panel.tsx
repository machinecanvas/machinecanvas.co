"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { aiAvailable, askToNotify, isApp } from "@/lib/native";
import { useGame } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";
import { LegEditor, legsAreValid, type DraftLeg } from "./leg-editor";
import { RewardEditor, rewardsAreValid } from "./reward-editor";

export function SettingsPanel() {
  const router = useRouter();
  const { settings, rewards: savedRewards, rules: savedRules, saveRewards, archiveGoal, updateSettings, reset } = useGame();
  const { active } = useGameView();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; body: string; action: string; run: () => void } | null>(null);
  const [bellNote, setBellNote] = useState<string | null>(null);

  const setBell = async (on: boolean) => {
    setBellNote(null);
    if (on) {
      if (!(await askToNotify())) return setBellNote(isApp() ? "Notifications are off for Bet On You. Turn them on in your phone's Settings, then try again." : "Your browser is blocking notifications for this site. Allow them, then try again.");
    }
    updateSettings({ morningBell: on });
  };

  return (
    <div className="grid gap-10">
      <section>
        <h2 className="text-3xl">You</h2>
        <Label htmlFor="name" className="mt-3 mb-2 block text-base font-bold">First name</Label>
        <Input id="name" value={settings.name} maxLength={24} autoComplete="given-name" onChange={(e) => updateSettings({ name: e.target.value })} className="max-w-sm bg-felt" />
      </section>

      <section>
        <h2 className="text-3xl">Your goals</h2>
        <ul className="mt-3 grid gap-3">
          {active.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 panel p-4">
              <span className="min-w-40 flex-1 text-lg leading-tight font-bold">{g.statement}<span className="block font-normal text-chalk-dim">{g.title}, {g.legs.length} {g.legs.length === 1 ? "leg" : "legs"}</span></span>
              <Button variant="outline" onClick={() => setEditing(g)}>Edit goal</Button>
              <Button variant="ghost" onClick={() => setConfirm({ title: `Settle "${g.title}"?`, body: "Its legs stop appearing. Your history and payouts stay.", action: "Settle goal", run: () => archiveGoal(g.id) })}>Settle</Button>
            </li>
          ))}
        </ul>
        <Link href="/setup" className={buttonVariants({ className: "mt-3" })}>Add a goal</Link>
      </section>

      <Rewards key={JSON.stringify([savedRewards, savedRules])} goals={active.map((g) => g.raw)} initial={{ rewards: savedRewards, rules: savedRules }} onSave={saveRewards} />

      <section>
        <h2 className="text-3xl">Morning bell</h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 panel p-4">
          <Label htmlFor="bell" className="flex min-h-11 items-center gap-3 text-base font-bold"><Switch id="bell" checked={settings.morningBell} onCheckedChange={setBell} /> Tell me when today&apos;s bet is live</Label>
          <Label htmlFor="bell-time" className="flex items-center gap-3 text-base">At <Input id="bell-time" type="time" value={settings.morningTime} onChange={(e) => e.target.value && updateSettings({ morningTime: e.target.value })} className="w-32" /></Label>
          {!isApp() && <p className="basis-full text-sm text-chalk-dim">On the website this rings only while Bet On You is open in a tab.</p>}
          {bellNote && <p className="basis-full text-destructive" role="alert">{bellNote}</p>}
        </div>
      </section>

      <section>
        <h2 className="text-3xl">Sounds</h2>
        <div className="mt-3 panel p-4">
          <Label htmlFor="sounds" className="flex min-h-11 items-center gap-3 text-base font-bold"><Switch id="sounds" checked={!settings.quiet} onCheckedChange={(on) => updateSettings({ quiet: !on })} /> Pops and fanfares when I win</Label>
        </div>
      </section>

      {isApp() && (
        <section>
          <h2 className="text-3xl">Home screen widget</h2>
          <p className="mt-2 text-chalk-dim">Keep your &quot;I am&quot; line where you&apos;ll see it. Press and hold your home screen, tap Edit, then Add Widget, and search for Bet On You. Anyone who sees your home screen can read it.</p>
        </section>
      )}

      <section>
        <h2 className="text-3xl">Your data</h2>
        <p className="mt-2 text-chalk-dim">Everything is saved on this device only.{aiAvailable() && " If you allow it, Claude also gets the goal or task it needs to help you."}</p>
        {aiAvailable() && (
          <div className="mt-3 panel p-4">
            <Label htmlFor="ai" className="flex min-h-11 items-center gap-3 text-base font-bold"><Switch id="ai" checked={settings.aiConsent === true} onCheckedChange={(on) => updateSettings({ aiConsent: on })} /> Let Claude write my steps and coach me</Label>
            <p className="mt-1 text-sm text-chalk-dim">Sends Anthropic your goal, free time, &quot;I am&quot; line and current task. Never your name, rewards, evidence or history. Anthropic may keep it for 30 days.</p>
          </div>
        )}
        <Button variant="destructive" className="mt-3" onClick={() => setConfirm({ title: "Clear everything?", body: "This deletes your goals, history, streak, payouts and evidence from this device. It can't be undone.", action: "Clear everything", run: () => { reset(); router.push("/"); } })}>Clear everything</Button>
      </section>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="p-6">
          <DialogTitle className="pr-10">{confirm?.title}</DialogTitle>
          <DialogDescription className="text-base">{confirm?.body}</DialogDescription>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { confirm?.run(); setConfirm(null); }}>{confirm?.action}</Button>
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>

      {editing && <EditLegs goal={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function EditLegs({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const updateLegs = useGame((s) => s.updateLegs);
  const updateStatement = useGame((s) => s.updateStatement);
  const [statement, setStatement] = useState(goal.statement);
  const [legs, setLegs] = useState<DraftLeg[]>(goal.legs);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto bg-turf p-5 sm:max-w-2xl">
        <DialogTitle className="pr-10">{goal.title}</DialogTitle>
        <DialogDescription className="text-base">Changes apply from today. Past days stay as they were.</DialogDescription>
        <div>
          <Label htmlFor="edit-statement" className="mb-2 block text-base font-bold">Say it like it&apos;s already true</Label>
          <Input id="edit-statement" value={statement} maxLength={80} onChange={(e) => setStatement(e.target.value)} className="bg-felt" />
        </div>
        <LegEditor legs={legs} onChange={setLegs} />
        <Button size="lg" disabled={!legsAreValid(legs) || statement.trim().length < 3} onClick={() => { updateStatement(goal.id, statement.trim()); updateLegs(goal.id, legs); onClose(); }}>Save goal</Button>
      </DialogContent>
    </Dialog>
  );
}

function Rewards({ goals, initial, onSave }: { goals: string[]; initial: Pick<ReturnType<typeof useGame.getState>, "rewards" | "rules">; onSave: ReturnType<typeof useGame.getState>["saveRewards"] }) {
  const [rewards, setRewards] = useState(initial.rewards);
  const [rules, setRules] = useState(initial.rules);
  const changed = JSON.stringify([rewards, rules]) !== JSON.stringify([initial.rewards, initial.rules]);
  return (
    <section>
      <h2 className="mb-3 text-3xl">Rewards and rules</h2>
      <RewardEditor goals={goals} rewards={rewards} rules={rules} onRewards={setRewards} onRules={setRules} />
      <Button className="mt-3" disabled={!changed || !rewardsAreValid(rewards)} onClick={() => onSave(rewards, rules)}>Save rewards</Button>
    </section>
  );
}
