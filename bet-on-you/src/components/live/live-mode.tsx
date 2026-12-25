"use client";

import { Camera, CameraOff, Mic, MicOff, Pause, Play, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Drip } from "@/components/drip/drip";
import { Choice } from "@/components/choice";
import { Button, buttonVariants } from "@/components/ui/button";
import { coachLine, type CoachCue, type CoachScript } from "@/lib/ai/coach";
import { aiAvailable, postJson } from "@/lib/native";
import { speak } from "@/lib/speak";
import { useGame } from "@/lib/store";
import { useGameView } from "@/lib/use-game-view";
import { cn } from "@/lib/utils";
import { GetGoing } from "./get-going";
import { Toggle } from "./toggle";
import { useSensors } from "./use-sensors";

/** How long before the coach checks in. Longer with no camera or mic to go on. */
const QUIET_MS = { sensing: 60_000, blind: 180_000 };
const AWAY_MS = 15_000;

interface Session {
  legId: string;
  totalMs: number;
  /** Time banked before the current stretch. */
  bankedMs: number;
  /** When the current stretch began, or null while paused. */
  runningSince: number | null;
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function LiveMode() {
  const { today, log, active } = useGameView();
  const voice = useGame((s) => s.settings.coachVoice);
  const aiConsent = useGame((s) => s.settings.aiConsent);
  const hat = useGame((s) => s.hat);
  const { toggleLeg, updateSettings } = useGame.getState();

  const open = log?.legs.filter((l) => !l.doneAt) ?? [];
  const [picked, setPicked] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [arming, setArming] = useState(false);
  const [now, setNow] = useState(0);
  const [line, setLine] = useState("");
  const [asking, setAsking] = useState(false);

  const lastSeen = useRef(0);
  const latest = useRef("");
  const script = useRef<CoachScript | null>(null);
  const said = useRef({ halfway: false, time: false, quiet: 0, away: 0, stuck: 0 });
  const { on, error, level, videoRef, toggle } = useSensors(() => { lastSeen.current = Date.now(); });
  const sensing = on.mic || on.camera;

  const leg = log?.legs.find((l) => l.legId === (session?.legId ?? picked)) ?? open[0];
  const elapsed = session ? session.bankedMs + (session.runningSince ? Math.max(0, now - session.runningSince) : 0) : 0;
  const left = session ? session.totalMs - elapsed : 0;
  const running = !!session?.runningSince;

  const tell = (text: string) => {
    setLine(text);
    speak(text, useGame.getState().settings.coachVoice);
  };
  const say = (cue: CoachCue, count = 0) => {
    if (!leg) return;
    const text = coachLine(cue, leg, count, script.current);
    tell(text);
  };
  const notice = useEffectEvent(say);

  // The clock, plus everything the coach notices from it.
  useEffect(() => {
    if (!session?.runningSince) return;
    const since = session.runningSince;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      const used = session.bankedMs + t - since;
      if (used >= session.totalMs) {
        if (!said.current.time) { said.current.time = true; setAsking(false); notice("time"); }
      } else if (!said.current.halfway && used >= session.totalMs / 2) {
        said.current.halfway = true;
        notice("halfway");
      } else if (document.visibilityState === "visible" && t - lastSeen.current > (sensing ? QUIET_MS.sensing : QUIET_MS.blind)) {
        lastSeen.current = t;
        setAsking(true);
        notice("quiet", said.current.quiet++);
      }
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [session, sensing]);

  // Leaving the tab for a while is the clearest sign of a stall.
  useEffect(() => {
    if (!running) return;
    let leftAt = 0;
    const onChange = () => {
      if (document.visibilityState === "hidden") leftAt = Date.now();
      else if (leftAt && Date.now() - leftAt > AWAY_MS) {
        lastSeen.current = Date.now();
        setAsking(true);
        notice("away", said.current.away++);
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [running]);

  useEffect(() => () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }, []);

  /** Written while they get going, so the coach never keeps them waiting. */
  const fetchScript = async (legId: string) => {
    script.current = null;
    latest.current = legId;
    if (!useGame.getState().settings.aiConsent || !aiAvailable()) return;
    const statement = active.find((g) => g.id === leg?.goalId)?.statement ?? "";
    const body = { statement, task: leg?.title, minutes: leg?.minutes, tip: leg?.tip, starter: leg?.starter };
    const res = await postJson("/api/coach", body).then((r) => r.json()).catch(() => null);
    if (latest.current === legId) script.current = res?.script ?? null;
  };

  const start = () => {
    if (!leg) return;
    const t = Date.now();
    setArming(false);
    said.current = { halfway: false, time: false, quiet: 0, away: 0, stuck: 0 };
    lastSeen.current = t;
    setNow(t);
    setAsking(false);
    setSession({ legId: leg.legId, totalMs: leg.minutes * 60_000, bankedMs: 0, runningSince: t });
    say("start");
    void fetchScript(leg.legId);
  };
  const arm = () => {
    lastSeen.current = Date.now();
    setArming(true);
    tell(`Right, "${leg?.title}". I'm watching the clock.`);
  };
  const pause = () => {
    setSession((s) => s && { ...s, bankedMs: elapsed, runningSince: null });
    setAsking(false);
    say("break");
  };
  const resume = () => {
    const t = Date.now();
    lastSeen.current = t;
    setNow(t);
    setSession((s) => s && { ...s, runningSince: t });
    say("back");
  };
  const answer = (cue: CoachCue) => {
    lastSeen.current = Date.now();
    setAsking(false);
    say(cue, cue === "stuck" ? said.current.stuck++ : 0);
  };
  const addFive = () => {
    said.current.time = false;
    lastSeen.current = Date.now();
    setSession((s) => s && { ...s, totalMs: Math.max(s.totalMs, elapsed) + 5 * 60_000 });
    setLine("Five more. Finish strong.");
  };
  const land = () => {
    if (leg && !leg.doneAt) toggleLeg(today, leg.legId);
    setSession(null);
    setPicked(null);
    setLine("");
  };

  if (!leg) {
    return (
      <div className="panel p-8 text-center">
        <h2 className="text-4xl">{log?.legs.length ? "Every leg is in" : "No legs today"}</h2>
        <p className="mt-2 text-chalk-dim">{log?.legs.length ? "Nothing left to go live on. Enjoy it." : "Live mode opens when there's something to land."}</p>
        <Link href={log?.legs.length ? "/payouts" : "/"} className={cn(buttonVariants(), "mt-5")}>{log?.legs.length ? "Go to payouts" : "Back to the slip"}</Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
      {arming && !session ? (
        <GetGoing key={leg.legId} leg={leg} listening={on.mic} lastHeard={lastSeen} line={line} onSay={tell} onStart={start} onCancel={() => { setArming(false); setLine(""); }} />
      ) : (
      <section className="panel p-5 sm:p-7" aria-label="Session">
        <Drip mood={running ? "cheer" : "happy"} hat={hat} className="float-right w-24 sm:w-32" />
        <div className="flex items-center gap-2 font-bold">
          <span className={cn("size-3 rounded-full", running ? "live-dot bg-pen" : "bg-rail")} />
          {running ? "Live" : session ? "Paused" : "Ready"}
        </div>
        <h2 className="mt-3 text-4xl sm:text-5xl">{leg.title}</h2>
        <p className={cn("figures mt-5 text-[clamp(7rem,28vw,13rem)]", session && left <= 0 ? "text-hot" : "text-hot")} role="timer">
          {clock(session ? left : leg.minutes * 60_000)}
        </p>
        <div className="mt-4 h-3 overflow-hidden rounded-xs bg-felt-raised">
          <div className="h-full origin-left bg-slip" style={{ transform: `scaleX(${session ? Math.min(1, elapsed / session.totalMs) : 0})` }} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {!session ? (
            <>
              <Button size="lg" onClick={start}><Play className="fill-current" /> Go live</Button>
              <Button size="lg" variant="outline" onClick={arm}>I&apos;m putting it off</Button>
            </>
          ) : (
            <>
              <Button size="lg" onClick={land}>Land this leg</Button>
              {left <= 0 ? <Button size="lg" variant="outline" onClick={addFive}>Add 5 min</Button>
                : running ? <Button size="lg" variant="outline" onClick={pause}><Pause /> Pause</Button>
                : <Button size="lg" variant="outline" onClick={resume}><Play /> Resume</Button>}
              <Button size="lg" variant="ghost" onClick={() => { setSession(null); setLine(""); }}>End</Button>
            </>
          )}
        </div>
        {!session && open.length > 1 && (
          <div className="mt-8">
            <h3 className="mb-3 text-2xl">Pick a leg</h3>
            <Choice label="Leg" value={leg.legId} onChange={setPicked} options={open.map((l) => ({ value: l.legId, label: l.title }))} className="[&_button]:py-2 [&_button]:text-left" />
          </div>
        )}
      </section>
      )}

      <div className="grid gap-5">
        {(!arming || session) && (
        <section className="slip-paper rounded-xl p-5" aria-label="Coach">
          <h2 className="text-2xl">Your coach</h2>
          <p className="mt-2 min-h-14 text-lg leading-snug" role="status">
            {line || "Go live and I'll keep you company. Dragging your feet? Tell me, and I'll get you moving."}
          </p>
          {session && running && (
            <div className="mt-4 flex flex-wrap gap-2">
              {asking && <PaperButton onClick={() => answer("back")}>I&apos;m on it</PaperButton>}
              <PaperButton onClick={() => answer("stuck")}>I&apos;m stuck</PaperButton>
              {asking && <PaperButton onClick={pause}>Take five</PaperButton>}
            </div>
          )}
        </section>
        )}

        <section className="panel p-5" aria-label="Accountability">
          <h2 className="text-2xl">Keep an eye on me</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Toggle on={on.camera} onClick={() => toggle("camera")} label="Camera" icons={[Camera, CameraOff]} />
            <Toggle on={on.mic} onClick={() => toggle("mic")} label="Mic" icons={[Mic, MicOff]} />
            <Toggle on={voice} onClick={() => updateSettings({ coachVoice: !voice })} label="Voice" icons={[Volume2, VolumeX]} />
          </div>
          <video ref={videoRef} muted playsInline aria-label="Your camera" className={cn("mt-3 aspect-video w-full -scale-x-100 rounded-lg bg-turf object-cover", !on.camera && "hidden")} />
          {on.mic && (
            <div className="mt-3 h-2 overflow-hidden rounded-xs bg-felt-raised" aria-hidden>
              <div className="h-full origin-left bg-steel transition-transform duration-150" style={{ transform: `scaleX(${level})` }} />
            </div>
          )}
          {error && <p className="mt-3 text-destructive" role="alert">{error}</p>}
          <p className="mt-3 text-sm text-chalk-dim">Camera and mic are optional. They only notice movement and sound, on this device. Nothing is recorded or sent.{aiConsent && aiAvailable() ? " Your task is sent to Claude, an AI, to write what the coach says." : " The coach is built in."}</p>
        </section>
      </div>
    </div>
  );
}

function PaperButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <Button variant="paper" onClick={onClick}>{children}</Button>;
}
