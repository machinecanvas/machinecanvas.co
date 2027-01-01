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
import type { GoalPlan, Level } from "@/lib/ai/types";
import { addDays, formatDay, weekday } from "@/lib/dates";
import { AI_PLANS_A_MONTH, aiPlansLeft, emptyGame, useGame } from "@/lib/store";
import type { Rewards, Rules } from "@/lib/types";
import { NO_ANSWERS, ODDS_QUESTIONS, openingChance, priceFor, type OddsAnswers } from "@/lib/odds";
import { HORIZONS, hoursBy } from "@/lib/road";
import { cn } from "@/lib/utils";
import { Flaps } from "@/components/board/price-board";
import { Road } from "@/components/board/road";
import { Adult, CodeForm, SignUpFields, useCode } from "@/components/people/sign-up";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PEOPLE } from "@/lib/edition";
import { LIVE } from "@/lib/live";
import { emailLooksRight } from "@/lib/account";
import { CoachStyle, WakeUp } from "./about-you";
import { AiPermission } from "./ai-permission";
import { StretchEditor } from "./stretch-editor";
import { legsAreValid } from "./leg-editor";
import { useDictation } from "./use-dictation";
import { RewardEditor, rewardsAreValid } from "./reward-editor";

const EXAMPLES = ["Run a marathon", "Run my own business full time", "Buy my first home", "Speak fluent Spanish"];
const STEPS = ["You", "Your dream", "Your odds", "Your plan", "Your rewards", "Place it"];
/** Long enough to read as work being done, short enough not to drag. */
const COMPILE_MS = 1100;
const LEVELS: { value: Level; label: string }[] = [{ value: "new", label: "Total beginner" }, { value: "some", label: "I've done a bit" }, { value: "strong", label: "Already good at it" }];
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
  const name = draftName ?? (saved.isDemo ? saved.account?.name ?? "" : saved.settings.name);
  const [email, setEmail] = useState(saved.account?.email ?? "");
  const [adult, setAdult] = useState(!!saved.account);
  const code = useCode();
  const [coding, setCoding] = useState(false);
  const introduce = async () => {
    // The name is saved with the goal, at the end.
    if (!PEOPLE) return go(1);
    const known = saved.account?.token && saved.account.email === email.trim().toLowerCase();
    if (LIVE && !known) return setCoding(await code.send(name, email));
    if (LIVE && name.trim() !== saved.account?.name) {
      if (!(await code.rename(name))) return;
    } else if (!LIVE) saved.signUp(name, email);
    go(1);
  };
  // Someone adding another goal has already introduced themselves.
  const [at, setStep] = useState<number | null>(null);
  const step = at ?? (saved.isDemo || !saved.goals.length ? 0 : 1);
  const [goal, setGoal] = useState("");
  const voice = useDictation((text) => setGoal(text.slice(0, 300)));
  const [minutes, setMinutes] = useState(45);
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  const [months, setMonths] = useState(12);
  const [level, setLevel] = useState<Level>("new");
  const [answers, setAnswers] = useState<OddsAnswers>(NO_ANSWERS);
  const opening = openingChance(answers, level, (minutes * daysPerWeek) / 60);
  const price = priceFor(opening);
  const [have, setHave] = useState("");
  const [hurdle, setHurdle] = useState("");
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

  const canUseClaude = aiAvailable() && aiPlansLeft(saved, saved.today) > 0;

  const compile = async () => {
    setError(null);
    if (canUseClaude && saved.settings.aiConsent === null) return setAsking(true);
    await write(canUseClaude && saved.settings.aiConsent === true);
  };

  const write = async (withClaude: boolean) => {
    const req = { goal: goal.trim(), minutesPerDay: minutes, daysPerWeek, months, level, have: have.trim(), hurdle: hurdle.trim() };
    setBusy(true);
    try {
      const [res] = await Promise.all([
        // Offline or unreachable is no reason to stop someone starting.
        withClaude ? postJson("/api/plan", req).catch(() => null) : null,
        new Promise((r) => setTimeout(r, COMPILE_MS)),
      ]);
      const body = await res?.json().catch(() => null);
      if (res && res.status >= 400 && res.status < 500) throw new Error(body?.error);
      if (body?.source === "claude") saved.countAiPlan();
      setPlan(res?.ok && body ? body : buildPlan(req));
      go(3);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Couldn't build the plan. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const toQuestions = () => {
    if (voice.listening) voice.toggle();
    go(2);
  };

  const firstDay = plan && [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(saved.today, startIn + n)).find((d) => plan.legs.some((l) => !l.phase && l.days.includes(weekday(d))));

  const place = () => {
    if (!plan) return;
    saved.placeGoal(name.trim(), { ...plan, statement: plan.statement.trim() }, goal.trim(), months, opening, addDays(saved.today, startIn), rewards, rules);
    // The first dream is the ultimate one, so its profile comes next.
    router.push(!PEOPLE || (saved.profile && !saved.isDemo) ? "/" : "/me");
    onDone();
  };

  const canGo = [name.trim().length > 0 && (!PEOPLE || emailLooksRight(email)) && adult && !code.busy, goal.trim().length >= 3, !busy, !!plan && plan.statement.trim().length >= 3 && legsAreValid(plan.legs), rewardsAreValid(rewards), true][step];
  const next = [introduce, toQuestions, compile, () => go(4), () => go(5), place][step];
  const nextLabel = [code.busy && !coding ? "Sending your code…" : "That's me", "Next", busy ? "Making your plan…" : "Make my plan", "Set my rewards", "Check the slip", "Place bet"][step];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top))] max-w-4xl flex-col px-4 sm:px-6">
      <header className="flex h-16 items-center gap-3">
        {step === 0 ? (
          <Link href="/" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))} aria-label="Leave setup"><ArrowLeft /></Link>
        ) : (
          <Button variant="ghost" size="icon" onClick={() => go(step - 1)} aria-label="Back"><ArrowLeft /></Button>
        )}
        <div className="flex-1">
          <div className="flex gap-1.5" aria-hidden>{STEPS.map((x, i) => <div key={x} className={`h-2 flex-1 rounded-xs ${i <= step ? "bg-slip" : "bg-felt-raised"}`} />)}</div>
          <p className="mt-1 text-sm"><strong>{STEPS[step]}</strong><span className="text-chalk-dim">, step {step + 1} of {STEPS.length}</span></p>
        </div>
      </header>

      <main className="flex-1 py-8">
        {step === 0 && (
          <>
            <Drip mood="cheer" className="float-right w-24 sm:w-32" />
            <h1 className="text-6xl sm:text-7xl">This one&apos;s about you</h1>
            <p className="mt-3 max-w-[60ch] text-lg text-chalk-dim">{PEOPLE ? "Tell Drip who you are. No password, and your first 14 days are free." : "Tell Drip who you are. No sign-up, and your name stays on this phone."}</p>
            <Label htmlFor="name" className="mt-8 mb-2 block text-base font-bold">Your first name</Label>
            <Input id="name" value={name} maxLength={24} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className="mb-5 max-w-sm bg-felt" />
            {PEOPLE ? <SignUpFields email={email} adult={adult} onEmail={setEmail} onAdult={setAdult} /> : <Adult adult={adult} onAdult={setAdult} />}
            {code.error && !coding && <p className="mt-2 text-destructive" role="alert">{code.error}</p>}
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
          </>
        )}

        {step === 2 && (
          <>
            <Drip mood="happy" className="float-right w-24 sm:w-32" />
            <h1 className="text-6xl sm:text-7xl">What are the odds?</h1>
            <p className="mt-3 max-w-[60ch] text-lg text-chalk-dim">Be honest. Your answers set your opening odds, then your steps move them.</p>
            <div className="sticky top-[calc(env(safe-area-inset-top)+0.5rem)] z-10 clear-both mt-6 flex items-center justify-between gap-3 rounded-xl bg-slip px-4 py-3 text-slip-ink" role="status" aria-label="Your opening odds">
              <p className="leading-tight"><span className="block text-slip-dim">You&apos;d open at</span><b className="font-heading text-2xl font-normal">{price.standing}</b></p>
              <Flaps price={price} small />
            </div>
            <p className="mt-8 mb-2 font-bold">Where are you starting from?</p>
            <Choice label="Starting from" value={level} onChange={setLevel} options={LEVELS} />
            {(Object.keys(ODDS_QUESTIONS) as (keyof OddsAnswers)[]).map((k) => (
              <div key={k} className="mt-8">
                <p className="mb-2 font-bold">{ODDS_QUESTIONS[k].ask}</p>
                <Choice<string> label={ODDS_QUESTIONS[k].ask} value={answers[k]} onChange={(v) => setAnswers({ ...answers, [k]: v })} options={ODDS_QUESTIONS[k].options} />
              </div>
            ))}
            <Label htmlFor="have" className="mt-8 mb-2 block text-base font-bold">What have you already got going for you?</Label>
            <Textarea id="have" value={have} maxLength={200} onChange={(e) => setHave(e.target.value)} placeholder="Kit, savings, skills, people who'd help" className="bg-felt" />
            <Label htmlFor="hurdle" className="mt-8 mb-2 block text-base font-bold">What could get in the way?</Label>
            <Textarea id="hurdle" value={hurdle} maxLength={200} onChange={(e) => setHurdle(e.target.value)} placeholder="Shifts, kids, money, a dodgy knee" className="bg-felt" />
            {aiAvailable() && !canUseClaude && <p className="mt-6 text-chalk-dim" role="note">You&apos;ve had your {AI_PLANS_A_MONTH} AI plans for this month, so this one will be a starter plan you can edit.</p>}
            {busy && saved.settings.aiConsent && canUseClaude && <p className="mt-8 text-chalk-dim" role="status">This can take up to a minute. Your whole plan is being written for you.</p>}
            {error && <p className="mt-6 text-destructive" role="alert">{error}</p>}
          </>
        )}

        {step === 3 && plan && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-6xl font-black">{plan.title}</h1>
            <Label htmlFor="statement" className="mt-6 mb-2 block text-base font-bold">Say it like it&apos;s already true</Label>
            <Input id="statement" value={plan.statement} maxLength={80} onChange={(e) => setPlan({ ...plan, statement: e.target.value })} className="h-16 bg-felt font-heading text-3xl font-extrabold text-hot md:text-3xl" />
            <p className="mt-2 text-chalk-dim">You&apos;ll see this every day when you open the app.</p>
            <h2 className="mt-10 mb-4 text-4xl">The road there</h2>
            <Road road={plan.road} dream={plan.title} months={months} />
            <p className="mt-5 text-lg">Do your steps and that&apos;s <strong>{hoursBy(plan.legs, months)} hours</strong> behind your dream by then.</p>
            {!!plan.needs.length && (
              <>
                <h2 className="mt-10 mb-3 text-4xl">What it takes</h2>
                <ul className="list-disc space-y-1.5 pl-5 text-lg leading-snug">{plan.needs.map((n) => <li key={n}>{n}</li>)}</ul>
              </>
            )}
            <h2 className="mt-10 text-4xl">Your daily steps</h2>
            <p className="mt-3 text-lg">They grow as you do. Change anything that doesn&apos;t fit your life, and it all goes in your diary.</p>
            {plan.source === "template" && <p className="mt-2 text-chalk-dim">This is a general starter plan, so make it yours.</p>}
            {plan.note && <p className="mt-4 rounded-lg bg-felt-raised p-4" role="note">{plan.note}</p>}
            <div className="mt-6"><StretchEditor legs={plan.legs} road={plan.road} dream={plan.title} months={months} onChange={(legs) => setPlan({ ...plan, legs })} /></div>
          </motion.div>
        )}

        {step === 4 && (
          <>
            <h1 className="text-6xl font-black">What do you win?</h1>
            <p className="mt-3 max-w-[60ch] text-lg text-chalk-dim">Pick things you&apos;ll genuinely look forward to. No one&apos;s judging.</p>
            <div className="mt-6">
              <RewardEditor goals={[goal, ...saved.goals.filter((g) => !g.archived && !saved.isDemo).map((g) => g.raw)]} rewards={rewards} rules={rules} onRewards={setRewards} onRules={setRules} />
            </div>
          </>
        )}

        {step === 5 && plan && (
          <div className="mx-auto max-w-lg">
            <motion.div initial={{ y: 40, rotate: -2 }} animate={{ y: 0, rotate: 0 }} className="slip-paper torn">
              <div className="px-6 py-4">
                <h1 className="text-5xl font-black">{plan.statement}</h1>
                <ul className="mt-4">
                  {plan.legs.filter((l) => !l.phase).map((l, i) => (
                    <li key={i} className="perforated flex justify-between gap-4 py-3">
                      <span className="leading-tight font-bold">{l.title}</span>
                      <span className="shrink-0 text-right leading-tight text-slip-dim">{l.minutes} min<br />{l.days.length} {l.days.length === 1 ? "day" : "days"} a week</span>
                    </li>
                  ))}
                </ul>
                <p className="perforated flex items-end justify-between gap-4 py-3"><span className="font-bold">Your opening odds</span><span className="figures text-4xl leading-none text-steel">{price.label}</span></p>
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
            {firstDay && firstDay !== addDays(saved.today, startIn) && <p className="mt-2 text-chalk-dim">That&apos;s a rest day in your plan, so your first steps are on {formatDay(firstDay, { weekday: "long", day: "numeric", month: "long" })}.</p>}
            <p className="mt-6 mb-2 font-bold">Daily alert</p>
            <WakeUp />
          </div>
        )}
      </main>

      <Dialog open={coding} onOpenChange={setCoding}>
        <DialogContent className="p-6"><CodeForm code={code} name={name} email={email} onDone={() => { setCoding(false); go(1); }} onBack={() => setCoding(false)} /></DialogContent>
      </Dialog>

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
        {step === 4 && !canGo && <p className="mt-2 text-center text-chalk-dim">Set a daily and a weekly reward to carry on.</p>}
      </footer>
    </div>
  );
}
