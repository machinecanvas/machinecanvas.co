"use client";

import { useState } from "react";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ask, sayWhy, usePeople, useSignedUp } from "@/lib/live";
import { REPORT_REASONS, type Person, type ReportReason } from "@/lib/people";
import { SignUp } from "./sign-up";

/** Report or block someone on the real list. */
export function KeepSafe({ person: p, onGone }: { person: Person; onGone: () => void }) {
  const signedUp = useSignedUp();
  const [open, setOpen] = useState<"report" | "block" | null>(null);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [said, setSaid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => { setOpen(null); setError(null); };
  const send = async (path: string, body: object, done: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await ask(path, body);
      close();
      done();
    } catch (e) {
      setError(sayWhy(e));
    }
    setBusy(false);
  };
  return (
    <div className="mt-6">
      {said ? <p role="status">{said}</p> : null}
      <div className="flex flex-wrap gap-2">
        {!said && <Button variant="ghost" onClick={() => setOpen("report")}>Report {p.name}</Button>}
        <Button variant="ghost" onClick={() => setOpen("block")}>Block {p.name}</Button>
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !o && close()}>
        <DialogContent className="p-6">
          {!signedUp ? <SignUp why={open === "block" ? `Block ${p.name}` : `Report ${p.name}`} onClose={close} /> : open === "block" ? (
            <>
              <DialogTitle className="pr-10">Block {p.name}?</DialogTitle>
              <DialogDescription className="text-base text-chalk">You won&apos;t see each other on the list, and you can&apos;t back each other. They aren&apos;t told.</DialogDescription>
              {error && <p className="text-destructive" role="alert">{error}</p>}
              <Button size="lg" disabled={busy} onClick={() => send("people/block", { id: p.id }, () => { void usePeople.getState().load(); onGone(); })}>Block {p.name}</Button>
              <Button variant="outline" onClick={close}>Not now</Button>
            </>
          ) : (
            <>
              <DialogTitle className="pr-10">What&apos;s wrong?</DialogTitle>
              <DialogDescription className="text-base text-chalk">{p.name} isn&apos;t told who reported them.</DialogDescription>
              <Choice<string> label="What's wrong" value={reason} onChange={(r) => setReason(r as ReportReason)} options={[...REPORT_REASONS]} />
              {error && <p className="text-destructive" role="alert">{error}</p>}
              <Button size="lg" disabled={!reason || busy} onClick={() => send("people/report", { id: p.id, reason }, () => setSaid("Thanks. We'll take a look."))}>Send report</Button>
              <Button variant="outline" onClick={close}>Not now</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
