"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emailLooksRight } from "@/lib/account";
import { ask, LIVE, sayWhy } from "@/lib/live";
import { useGame } from "@/lib/store";

interface FieldsProps { email: string; adult: boolean; onEmail: (email: string) => void; onAdult: (adult: boolean) => void }

/** The two things asked of everyone who signs up, whether they're backing or chasing. */
export function SignUpFields({ email, adult, onEmail, onAdult }: FieldsProps) {
  const [left, setLeft] = useState(false);
  const wrong = left && !!email.trim() && !emailLooksRight(email);
  return (
    <div>
      <Label htmlFor="email" className="mb-2 block text-base font-bold">Your email</Label>
      <Input id="email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={email} onBlur={() => setLeft(true)} onChange={(e) => onEmail(e.target.value)} aria-invalid={wrong} aria-describedby="email-help" className="max-w-sm bg-felt" />
      <p id="email-help" className="mt-2 text-sm text-chalk-dim" role="status">{wrong ? "That doesn't look like an email address." : LIVE ? "We'll send a code to check it's you. Nobody else sees it." : "Preview: it stays on this device and nothing is sent."}</p>
      <Adult adult={adult} onAdult={onAdult} />
    </div>
  );
}

export const Adult = ({ adult, onAdult }: Pick<FieldsProps, "adult" | "onAdult">) => (
  <Label htmlFor="adult" className="mt-3 flex min-h-11 items-center gap-3 text-base font-bold">
    <input id="adult" type="checkbox" checked={adult} onChange={(e) => onAdult(e.target.checked)} className="size-6 shrink-0 accent-slip" /> I&apos;m 18 or over
  </Label>
);

/** Sends a code, then checks it. Only used in a build with a server behind it. */
export function useCode() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = async (run: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await run();
      return true;
    } catch (e) {
      setError(sayWhy(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return {
    busy,
    error,
    send: (name: string, email: string) => attempt(async () => { await ask("account/code", { name: name.trim(), email: email.trim(), adult: true }); }),
    check: (email: string, code: string) => attempt(async () => {
      const a = await ask<{ token: string; name: string; email: string }>("account/check", { email: email.trim(), code });
      useGame.getState().signUp(a.name, a.email, a.token);
    }),
    /** For someone signed in: the server's name for them, then the phone's. */
    rename: (name: string) => attempt(async () => { useGame.getState().editAccount(await ask<{ name: string }>("account/rename", { name: name.trim() })); }),
    /** Moves a signed-in account to a new email, once its code is right. */
    move: (email: string, code: string) => attempt(async () => { useGame.getState().editAccount(await ask<{ email: string }>("account/move", { email: email.trim(), code })); }),
  };
}

/** Types in the code from the email. It sits inside a dialog. */
export function CodeForm({ code: c, name, email, check = c.check, onDone, onBack }: { code: ReturnType<typeof useCode>; name: string; email: string; check?: (email: string, code: string) => Promise<boolean>; onDone?: () => void; onBack: () => void }) {
  const [typed, setTyped] = useState("");
  const [again, setAgain] = useState(false);
  return (
    <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (await check(email, typed)) onDone?.(); }}>
      <DialogTitle className="pr-10">Check your email</DialogTitle>
      <DialogDescription className="text-base text-chalk wrap-anywhere">We&apos;ve sent 6 numbers to {email.trim()}. They work for 10 minutes. No sign of them? Look in your junk.</DialogDescription>
      <div>
        <Label htmlFor="code" className="mb-2 block text-base font-bold">Your code</Label>
        <Input id="code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} aria-invalid={!!c.error} className="h-14 max-w-48 bg-felt font-heading text-3xl tracking-widest md:text-3xl" />
      </div>
      {c.error ? <p className="text-destructive" role="alert">{c.error}</p> : again && <p role="status">Sent again. Use the newest one.</p>}
      <Button type="submit" size="lg" disabled={typed.length !== 6 || c.busy}>{c.busy ? "One moment…" : "That's my code"}</Button>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={c.busy} onClick={async () => { setTyped(""); setAgain(await c.send(name, email)); }}>Send another</Button>
        <Button type="button" variant="outline" disabled={c.busy} onClick={onBack}>Change my email</Button>
      </div>
    </form>
  );
}

/** Asked only when someone goes to do something with other people. It sits inside a dialog, which moves on once there's an account. */
export function SignUp({ why, onDone, onClose }: { why: string; onDone?: () => void; onClose: () => void }) {
  const { signUp, account, settings } = useGame();
  const [name, setName] = useState(account?.name ?? settings.name);
  const [email, setEmail] = useState(account?.email ?? "");
  const [adult, setAdult] = useState(false);
  const [sent, setSent] = useState(false);
  const code = useCode();
  const ready = !!name.trim() && emailLooksRight(email) && adult && !code.busy;
  if (sent) return <CodeForm code={code} name={name} email={email} onDone={onDone} onBack={() => setSent(false)} />;
  return (
    <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (!ready) return; if (LIVE) return setSent(await code.send(name, email)); signUp(name, email); onDone?.(); }}>
      <DialogTitle className="pr-10">{why}</DialogTitle>
      <DialogDescription className="text-base text-chalk">Quick sign-up first. It&apos;s free, and you don&apos;t need a goal of your own.{LIVE && " Been here before? Use the same email."}</DialogDescription>
      <div>
        <Label htmlFor="backer" className="mb-2 block text-base font-bold">Your first name</Label>
        <Input id="backer" value={name} maxLength={24} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className="max-w-sm bg-felt" />
      </div>
      <SignUpFields email={email} adult={adult} onEmail={setEmail} onAdult={setAdult} />
      {code.error && <p className="text-destructive" role="alert">{code.error}</p>}
      <Button type="submit" size="lg" disabled={!ready}>{code.busy ? "Sending your code…" : LIVE ? "Send my code" : "Sign up free"}</Button>
      <Button type="button" variant="outline" onClick={onClose}>Not now</Button>
    </form>
  );
}
