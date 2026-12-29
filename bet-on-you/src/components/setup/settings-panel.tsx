"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { aiAvailable, isApp } from "@/lib/native";
import { ask, LIVE, sayWhy, usePeople } from "@/lib/live";
import { useGame } from "@/lib/store";
import { legsOn } from "@/lib/engine";
import type { Goal } from "@/lib/types";
import { useGameView } from "@/lib/use-game-view";
import { CoachStyle, WakeUp } from "./about-you";
import { StretchEditor } from "./stretch-editor";
import { legsAreValid, type DraftLeg } from "./leg-editor";
import { RewardEditor, rewardsAreValid } from "./reward-editor";

export function SettingsPanel() {
  const router = useRouter();
  const { settings, account, rewards: savedRewards, rules: savedRules, saveRewards, archiveGoal, updateSettings, forgetAccount, saveProfile, profile, reset } = useGame();
  const { active, today } = useGameView();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; body: string; action: string; run: () => void } | null>(null);

  return (
    <div className="grid gap-10">
      <section>
        <h2 className="text-3xl">You</h2>
        <Label htmlFor="name" className="mt-3 mb-2 block text-base font-bold">First name</Label>
        <Input id="name" value={settings.name} maxLength={24} autoComplete="given-name" onChange={(e) => updateSettings({ name: e.target.value })} className="max-w-sm bg-felt" />
        {account && <p className="mt-3 wrap-anywhere text-chalk-dim">Signed up with {account.email}.</p>}
        {LIVE && account?.token && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => { void ask("account/signout").catch(() => {}); forgetAccount(); }}>Sign out</Button>
            <Button variant="ghost" onClick={() => setConfirm({ title: "Delete your account?", body: "This takes you off the list and deletes your profile, email and backing from our server. It can't be undone. Your goals and diary stay on this phone. If you've emailed us photos, reply to that email and we'll delete those too.", action: "Delete my account", run: () => void ask("account/delete").then(() => { forgetAccount(); if (profile) saveProfile({ ...profile, listed: false }); setNote("Your account's been deleted."); void usePeople.getState().load(); }, (e) => setNote(sayWhy(e))) })}>Delete my account</Button>
          </div>
        )}
        {note && <p className="mt-3" role="status">{note}</p>}
      </section>

      <section>
        <h2 className="text-3xl">Your goals</h2>
        <ul className="mt-3 grid gap-3">
          {active.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 panel p-4">
              <span className="min-w-40 flex-1 text-lg leading-tight font-bold">{g.statement}<span className="block font-normal text-chalk-dim">{g.title}, {legsOn(g, today).length} {legsOn(g, today).length === 1 ? "leg" : "legs"} on the go</span></span>
              <Button variant="outline" onClick={() => setEditing(g)}>Edit goal</Button>
              <Button variant="ghost" onClick={() => setConfirm({ title: `Settle "${g.title}"?`, body: "Its legs stop appearing. Your history and payouts stay.", action: "Settle goal", run: () => archiveGoal(g.id) })}>Settle</Button>
            </li>
          ))}
        </ul>
        <Link href="/setup" className={buttonVariants({ className: "mt-3" })}>Add a goal</Link>
      </section>

      <Rewards key={JSON.stringify([savedRewards, savedRules])} goals={active.map((g) => g.raw)} initial={{ rewards: savedRewards, rules: savedRules }} onSave={saveRewards} />

      <section>
        <h2 className="mb-3 text-3xl">Waking up</h2>
        <WakeUp />
      </section>

      <section>
        <h2 className="mb-3 text-3xl">Your coach</h2>
        <CoachStyle />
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
        <h2 className="text-3xl">What it costs</h2>
        <p className="mt-2 text-chalk-dim">This app is free for 14 days, then it&apos;s £1.99 a month or £12.99 a year. Looking is always free, and backing only costs what you give.</p>
        <Link href="/plus" className={buttonVariants({ variant: "outline", className: "mt-3" })}>See prices</Link>
      </section>

      <section>
        <h2 className="text-3xl">Your data</h2>
        <p className="mt-2 text-chalk-dim">{LIVE ? "Your goals, diary and evidence are saved on this device only. Our server holds your first name and email, who you've backed, and your profile once you go on the list." : "Everything is saved on this device only."}{aiAvailable() && " If you allow it, Claude also gets what it needs to write your plan."}</p>
        {aiAvailable() && (
          <div className="mt-3 panel p-4">
            <Label htmlFor="ai" className="flex min-h-11 items-center gap-3 text-base font-bold"><Switch id="ai" checked={settings.aiConsent === true} onCheckedChange={(on) => updateSettings({ aiConsent: on })} /> Let Claude write my plans</Label>
            <p className="mt-1 text-sm text-chalk-dim">Sends Anthropic your goal, your answers to the quick questions, and the time you can give, only when you tap Make my plan. Never your name, rewards, evidence or history. Anthropic may keep it for 30 days.</p>
          </div>
        )}
        <Button variant="destructive" className="mt-3" onClick={() => setConfirm({ title: "Clear everything?", body: "This deletes your goals, history, streak, payouts, evidence and sign-up details from this device. It can't be undone." + (LIVE && account?.token ? " It signs you out, but your account stays until you delete it." : ""), action: "Clear everything", run: () => { if (LIVE && account?.token) void ask("account/signout").catch(() => {}); reset(); router.push("/"); } })}>Clear everything</Button>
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
        <StretchEditor legs={legs} road={goal.road ?? []} dream={goal.title} months={goal.months ?? 12} onChange={setLegs} />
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
