"use client";

import { ArrowLeft, Mic, Square } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Choice } from "@/components/choice";
import { RewardIcon } from "@/components/reward-icon";
import { Drip } from "@/components/drip/drip";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { buildPlan } from "@/lib/ai/mock-planner";
import { aiAvailable, postJson } from "@/lib/native";
import type { GoalPlan } from "@/lib/ai/types";
import { addDays } from "@/lib/dates";
import { emptyGame, useGame } from "@/lib/store";
import type { Rewards, Rules } from "@/lib/types";
import { HORIZONS, hoursBy } from "@/lib/road";
import { cn } from "@/lib/utils";
import { Road } from "@/components/board/road";
import { CoachStyle, WakeUp } from "./about-you";
import { AiPermission } from "./ai-permission";
import { LegEditor, legsAreValid } from "./leg-editor";
import { useDictation } from "./use-dictation";
import { RewardEditor, rewardsAreValid } from "./reward-editor";

const EXAMPLES = ["Run a marathon", "Run my own business full time", "Buy my first home", "Speak fluent Spanish"];
const STEPS = ["You", "Dream", "Steps", "Rewards", "Place it"];
/** Long enough to read as work being done, short enough not to drag. */
const COMPILE_MS = 1100;
const BLANK = emptyGame();

export function SetupWizard() {
  // Finishing bumps the key, so the next goal starts from a blank slip.
  const [round, setRound] = useState(0);
  return <Wizard key={round} onDone={() => setRound((n) => n + 1)} />;
}

function Wizard({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const saved = useGame();
  const [draftName, setName] = useState<string | null>(null);
  const name = draftName ?? (saved.isDemo ? "" : saved.settings.name);
  // Someone adding another goal has already introduced themselves.
  const [at, setStep] = useState<number | null>(null);
  const step = at ?? (saved.isDemo || !saved.goals.length ? 0 : 1);
  const [goal, setGoal] = useState("");
  const voice = useDictation((text) => setGoal(text.slice(0, 300)));
  const [minutes, setMinutes] = useState(45);
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  const [months, setMonths] = useState(12);
  const [plan, setPlan] = useState<GoalPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Unset until edited here, so changes made in Settings meanwhile still show.
  const [draftRewards, setRewards] = useState<Rewards | null>(null);
  const [draftRules, setRules] = useState<Rules | null>(null);
  const rewards = draftRewards ?? (saved.isDemo ? BLANK.rewards : saved.rewards);
  const rules = draftRules ?? (saved.isDemo ? BLANK.rules : saved.rules);
  const [startIn, setStartIn] = useState(0);

  const go = (n: number) => {
    setStep(n);
    window.scrollTo({ top: 0 });
  };

  const compile = async () => {
    if (voice.listening) voice.toggle();
    setError(null);
    if (aiAvailable() && saved.settings.aiConsent === null) return setAsking(true);
    await write(aiAvailable() && saved.settings.aiConsent === true);
  };

  const write = async (withClaude: boolean) => {
    const req = { goal: goal.trim(), minutesPerDay: minutes, daysPerWeek, months };
    setBusy(true);
    try {
      const [res] = await Promise.all([
        // Offline or unreachable is no reason to stop someone starting.
        withClaude ? postJson("/api/plan", req).catch(() => null) : null,
        new Promise((r) => setTimeout(r, COMPILE_MS)),
      ]);
      const body = await res?.json().catch(() => null);
      if (res && res.status >= 400 && res.status < 500) throw new Error(body?.error);
      setPlan(res?.ok && body ? body : buildPlan(req));
      go(2);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Couldn't build the plan. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const place = () => {
    if (!plan) return;
    saved.placeGoal(name.trim(), { ...plan, statement: plan.statement.trim() }, goal.trim(), months, addDays(saved.today, startIn), rewards, rules);
    router.push("/");
    onDone();
  };

  const canGo = [name.trim().length > 0, goal.trim().length >= 3 && !busy, !!plan && plan.statement.trim().length >= 3 && legsAreValid(plan.legs), rewardsAreValid(rewards), true][step];
  const next = [() => go(1), compile, () => go(3), () => go(4), place][step];
  const nextLabel = ["That's me", busy ? "Working it out…" : "Work out how I get there", "Set my rewards", "Check the slip", "Place bet"][step];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top))] max-w-4xl flex-col px-4 sm:px-6">
      <header className="flex h-16 items-center gap-3">
        {step === 0 ? (
          <Link href="/" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))} aria-label="Leave setup"><ArrowLeft /></Link>
        ) : (
          <Button variant="ghost" size="icon" onClick={() => go(step - 1)} aria-label="Back"><ArrowLeft /></Button>
        )}
        <ol className="flex flex-1 gap-1.5" aria-label="Setup progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className="flex-1">
              <div className={`h-2 rounded-xs ${i <= step ? "bg-slip" : "bg-felt-raised"}`} />
              <span className={`text-sm ${i === step ? "font-bold" : "text-chalk-dim"}`}>{s}</span>
            </li>
          ))}
        </ol>
      </header>

      <main className="flex-1 py-8">
        {step === 0 && (
          <>
            <Drip mood="cheer" className="float-right w-24 sm:w-32" />
            <h1 className="text-6xl sm:text-7xl">This one&apos;s about you</h1>
            <p className="mt-3 max-w-[60ch] text-lg text-chalk-dim">Tell Drip who you are. No email and no password. It stays on this device.</p>
            <Label htmlFor="name" className="mt-8 mb-2 block text-base font-bold">Your first name</Label>
            <Input id="name" value={name} maxLength={24} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className="max-w-sm bg-felt" />
            <div className="mt-6"><WakeUp /></div>
            <div className="mt-6"><CoachStyle /></div>
          </>
        )}

        {step === 1 && (
          <>
            <Drip mood="wow" className="float-right w-24 sm:w-32" />
            <Label htmlFor="goal" className="block font-heading text-6xl leading-[0.9] font-black sm:text-7xl">Dream so big it scares you</Label>
            <p className="mt-3 max-w-[60ch] text-lg text-chalk-dim">However big it is, we&apos;ll work out the road there and hand you today&apos;s bit.</p>
            <Textarea id="goal" value={goal} maxLength={300} onChange={(e) => setGoal(e.target.value)} placeholder="Say it how you'd say it to a mate" className="mt-6 min-h-28 bg-felt text-xl" />
            {voice.supported && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button variant={voice.listening ? "paper" : "default"} onClick={voice.toggle}>
                  {voice.listening ? <><Square /> Stop recording</> : <><Mic /> Say it out loud</>}
                </Button>
                <p className="flex-1 basis-60 text-sm text-chalk-dim" role="status">{voice.listening ? "Listening. Say what you want." : "Your browser turns speech into text, and may use its maker's online service to do it."}</p>
              </div>
            )}
            {voice.error && <p className="mt-2 text-destructive" role="alert">{voice.error}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((x) => <Button key={x} variant="secondary" className="font-normal" onClick={() => setGoal(x)}>{x}</Button>)}
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-2 font-bold">Time you can give a day</p>
                <Choice label="Minutes a day" value={minutes} onChange={setMinutes} options={[15, 30, 45, 60, 90, 120].map((n) => ({ value: n, label: `${n} min` }))} />
              </div>
              <div>
                <p className="mb-2 font-bold">Days a week</p>
                <Choice label="Days a week" value={daysPerWeek} onChange={setDaysPerWeek} options={[3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }))} />
              </div>
              <div className="sm:col-span-2">
                <p className="mb-2 font-bold">When do you want it by?</p>
                <Choice label="How long" value={months} onChange={setMonths} options={HORIZONS} />
              </div>
            </div>
            {busy && saved.settings.aiConsent && aiAvailable() && <p className="mt-8 text-chalk-dim" role="status">This can take up to a minute. Your steps are being written for you.</p>}
            {error && <p className="mt-6 text-destructive" role="alert">{error}</p>}
          </>
        )}

        {step === 2 && plan && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-6xl font-black">{plan.title}</h1>
            <Label htmlFor="statement" className="mt-6 mb-2 block text-base font-bold">Say it like it&apos;s already true</Label>
            <Input id="statement" value={plan.statement} maxLength={80} onChange={(e) => setPlan({ ...plan, statement: e.target.value })} className="h-16 bg-felt font-heading text-3xl font-extrabold text-hot md:text-3xl" />
            <p className="mt-2 text-chalk-dim">You&apos;ll see this every day when you open the app.</p>
            <h2 className="mt-10 mb-4 text-4xl">The road there</h2>
            <Road road={plan.road} dream={plan.title} months={months} />
            <p className="mt-5 text-lg">Do your steps and that&apos;s <strong>{hoursBy(plan.legs, months)} hours</strong> behind your dream by then.</p>
            <h2 className="mt-10 text-4xl">Your first four weeks</h2>
            <p className="mt-3 text-lg">These steps start you off. Change anything that doesn&apos;t fit your life.</p>
            {plan.source === "template" && <p className="mt-2 text-chalk-dim">This is a general starter plan, so make it yours.</p>}
            {plan.note && <p className="mt-4 rounded-lg bg-felt-raised p-4" role="note">{plan.note}</p>}
            <div className="mt-6"><LegEditor legs={plan.legs} onChange={(legs) => setPlan({ ...plan, legs })} /></div>
          </motion.div>
        )}

        {step === 3 && (
          <>
            <h1 className="text-6xl font-black">What do you win?</h1>
            <p className="mt-3 max-w-[60ch] text-lg text-chalk-dim">Pick things you&apos;ll genuinely look forward to. No one&apos;s judging.</p>
            <div className="mt-6">
              <RewardEditor goals={[goal, ...saved.goals.filter((g) => !g.archived && !saved.isDemo).map((g) => g.raw)]} rewards={rewards} rules={rules} onRewards={setRewards} onRules={setRules} />
            </div>
          </>
        )}

        {step === 4 && plan && (
          <div className="mx-auto max-w-lg">
            <motion.div initial={{ y: 40, rotate: -2 }} animate={{ y: 0, rotate: 0 }} className="slip-paper torn">
              <div className="px-6 py-4">
                <h1 className="text-5xl font-black">{plan.statement}</h1>
                <ul className="mt-4">
                  {plan.legs.map((l, i) => (
                    <li key={i} className="perforated flex justify-between gap-4 py-3">
                      <span className="leading-tight font-bold">{l.title}</span>
                      <span className="shrink-0 text-right leading-tight text-slip-dim">{l.minutes} min<br />{l.days.length} {l.days.length === 1 ? "day" : "days"} a week</span>
                    </li>
                  ))}
                </ul>
                <dl className="perforated space-y-3 pt-4">
                  {([["Each day you land", rewards.daily], ["Each week you land", rewards.weekly]] as const).map(([label, r]) => (
                    <div key={label} className="flex items-center gap-3">
                      <RewardIcon name={r.icon} className="size-7 shrink-0" />
                      <div><dt className="text-sm text-slip-dim">{label}</dt><dd className="font-heading text-3xl leading-none font-black wrap-break-word">{r.name}</dd></div>
                    </div>
                  ))}
                </dl>
              </div>
            </motion.div>
            <p className="mt-6 mb-2 font-bold">Start</p>
            <Choice label="Start" value={startIn} onChange={setStartIn} options={[{ value: 0, label: "Today" }, { value: 1, label: "Tomorrow" }]} />
          </div>
        )}
      </main>

      <AiPermission
        open={asking}
        onClose={() => setAsking(false)}
        onAnswer={(yes) => {
          setAsking(false);
          saved.updateSettings({ aiConsent: yes });
          void write(yes);
        }}
      />

      <footer className="sticky bottom-0 bg-turf pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button size="lg" className="w-full" disabled={!canGo} onClick={next}>{nextLabel}</Button>
        {step === 3 && !canGo && <p className="mt-2 text-center text-chalk-dim">Set a daily and a weekly reward to carry on.</p>}
      </footer>
    </div>
  );
}
