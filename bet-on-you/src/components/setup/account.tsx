"use client";

import { useState } from "react";
import { CodeForm, SignUp, useCode } from "@/components/people/sign-up";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { emailLooksRight, type Account } from "@/lib/account";
import { ask, LIVE, sayWhy, usePeople } from "@/lib/live";
import { useGame } from "@/lib/store";

/** Who you are: sign up, sign in, change your name or email, sign out or delete it all. */
export function AccountPanel() {
  const { account, forgetAccount, profile, saveProfile } = useGame();
  const [open, setOpen] = useState<"join" | "edit" | "delete" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // A live build needs a checked email. Without a token it's only something typed in once.
  const known = account && (!LIVE || account.token) ? account : null;
  const close = () => setOpen(null);
  const start = (what: "join" | "edit" | "delete") => { setNote(null); setOpen(what); };

  const remove = async () => {
    close();
    try {
      await ask("account/delete");
      forgetAccount();
      if (profile) saveProfile({ ...profile, listed: false });
      setNote("Your account's been deleted.");
      void usePeople.getState().load();
    } catch (e) {
      setNote(sayWhy(e));
    }
  };

  return (
    <section>
      <h2 className="text-3xl">Your account</h2>
      <div className="mt-3 panel p-4">
        {known ? (
          <>
            <dl className="grid gap-3">
              <div><dt className="text-chalk-dim">First name</dt><dd className="text-lg font-bold wrap-anywhere">{known.name}</dd></div>
              <div><dt className="text-chalk-dim">Email</dt><dd className="text-lg font-bold wrap-anywhere">{known.email}</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => start("edit")}>Change name or email</Button>
              {LIVE && <Button variant="outline" onClick={() => { void ask("account/signout").catch(() => {}); forgetAccount(); setNote("You're signed out."); }}>Sign out</Button>}
              {LIVE && <Button variant="ghost" onClick={() => start("delete")}>Delete my account</Button>}
            </div>
          </>
        ) : (
          <>
            <p>Sign up to back people and go on the list. Been here before? Use the same email.</p>
            <Button className="mt-3" onClick={() => start("join")}>Sign up or sign in</Button>
          </>
        )}
      </div>
      {note && <p className="mt-3" role="status">{note}</p>}

      <Dialog open={!!open} onOpenChange={(o) => !o && close()}>
        <DialogContent className="p-6">
          {open === "join" && !known && <SignUp why="Sign up or sign in" onDone={close} onClose={close} />}
          {open === "edit" && known && <EditAccount account={known} onDone={(said) => { close(); setNote(said); }} onClose={close} />}
          {open === "delete" && (
            <>
              <DialogTitle className="pr-10">Delete your account?</DialogTitle>
              <DialogDescription className="text-base">This takes you off the list and deletes your profile, email and backing from our server. It can&apos;t be undone. Your goals and diary stay on this phone. If you&apos;ve emailed us photos, reply to that email and we&apos;ll delete those too.</DialogDescription>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void remove()}>Delete my account</Button>
                <Button variant="outline" onClick={close}>Cancel</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** A new name saves straight away. A new email only counts once its code has been typed in. */
function EditAccount({ account, onDone, onClose }: { account: Account; onDone: (said: string) => void; onClose: () => void }) {
  const editAccount = useGame((s) => s.editAccount);
  const [name, setName] = useState(account.name);
  const [email, setEmail] = useState(account.email);
  const [coding, setCoding] = useState(false);
  const code = useCode();
  const moved = email.trim().toLowerCase() !== account.email.toLowerCase();
  const renamed = name.trim() !== account.name;
  const ready = !!name.trim() && emailLooksRight(email) && (moved || renamed) && !code.busy;
  const save = async () => {
    if (!LIVE) editAccount({ name: name.trim(), email: email.trim() });
    else {
      if (renamed && !(await code.rename(name))) return;
      if (moved) return setCoding(await code.send(name, email));
    }
    onDone("Saved.");
  };
  if (coding) return <CodeForm code={code} name={name} email={email} check={code.move} onDone={() => onDone("Saved. Use your new email from now on.")} onBack={() => setCoding(false)} />;
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (ready) void save(); }}>
      <DialogTitle className="pr-10">Your name and email</DialogTitle>
      <DialogDescription className="text-base text-chalk">{LIVE ? "If you change your email, we'll send a code to the new one to check it's yours." : "Preview: this stays on your device."}</DialogDescription>
      <div>
        <Label htmlFor="new-name" className="mb-2 block text-base font-bold">First name</Label>
        <Input id="new-name" value={name} maxLength={24} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className="max-w-sm bg-felt" />
      </div>
      <div>
        <Label htmlFor="new-email" className="mb-2 block text-base font-bold">Email</Label>
        <Input id="new-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className="max-w-sm bg-felt" />
      </div>
      {code.error && <p className="text-destructive" role="alert">{code.error}</p>}
      <Button type="submit" size="lg" disabled={!ready}>{code.busy ? "One moment…" : LIVE && moved ? "Send my code" : "Save"}</Button>
      <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
    </form>
  );
}
