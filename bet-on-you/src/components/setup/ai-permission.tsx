"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/** Asked once, before anything leaves the phone. Either answer gets a plan. */
export function AiPermission({ open, onAnswer, onClose }: { open: boolean; onAnswer: (yes: boolean) => void; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="p-6">
        <DialogTitle className="pr-10 text-4xl">Let Claude write your steps?</DialogTitle>
        <DialogDescription className="text-base text-chalk">
          Claude is an AI made by Anthropic, a separate company. If you say yes, we send it:
        </DialogDescription>
        <ul className="list-disc space-y-1 pl-5">
          <li>your goal, the time and days you can give, and how long you&apos;re giving it, to write your steps</li>
          <li>your &quot;I am&quot; line and the task you&apos;re on, to coach you when you go live</li>
        </ul>
        <p>Your name, rewards and history are never sent, and Anthropic may keep what is sent for 30 days. If you say no, you get our built-in steps and nothing is sent. You can change this in Settings.</p>
        <div className="grid gap-2">
          <Button size="lg" onClick={() => onAnswer(true)}>Yes, use Claude</Button>
          <Button size="lg" variant="outline" onClick={() => onAnswer(false)}>No, use built-in steps</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
