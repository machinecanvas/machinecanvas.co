"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emailLooksRight } from "@/lib/account";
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
      <p id="email-help" className="mt-2 text-sm text-chalk-dim" role="status">{wrong ? "That doesn't look like an email address." : "Preview: it stays on this device and nothing is sent."}</p>
      <Label htmlFor="adult" className="mt-3 flex min-h-11 items-center gap-3 text-base font-bold">
        <input id="adult" type="checkbox" checked={adult} onChange={(e) => onAdult(e.target.checked)} className="size-6 shrink-0 accent-slip" /> I&apos;m 18 or over
      </Label>
    </div>
  );
}

/** Asked only when someone goes to back a person. It sits inside a dialog, which moves on once there's an account. */
export function SignUp({ why, onClose }: { why: string; onClose: () => void }) {
  const signUp = useGame((s) => s.signUp);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(false);
  const ready = !!name.trim() && emailLooksRight(email) && adult;
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (ready) signUp(name, email); }}>
      <DialogTitle className="pr-10">{why}</DialogTitle>
      <DialogDescription className="text-base text-chalk">Quick sign-up first. It&apos;s free, and you don&apos;t need a goal of your own.</DialogDescription>
      <div>
        <Label htmlFor="backer" className="mb-2 block text-base font-bold">Your first name</Label>
        <Input id="backer" value={name} maxLength={24} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className="max-w-sm bg-felt" />
      </div>
      <SignUpFields email={email} adult={adult} onEmail={setEmail} onAdult={setAdult} />
      <Button type="submit" size="lg" disabled={!ready}>Sign up free</Button>
      <Button type="button" variant="outline" onClick={onClose}>Not now</Button>
    </form>
  );
}
