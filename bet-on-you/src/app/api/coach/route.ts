import { preflight, withCors } from "@/lib/cors";
import { hasClaude } from "@/lib/ai/claude";
import { writeCoachScript } from "@/lib/ai/claude-coach";

export const maxDuration = 30;

/** Lines for one live session. With no key or no answer the app keeps its built-in ones. */
async function handle(request: Request) {
  const body = await request.json().catch(() => null);
  const text = (k: string) => (typeof body?.[k] === "string" ? body[k].trim().slice(0, 200) : "");
  const leg = { statement: text("statement"), task: text("task"), minutes: Number(body?.minutes) || 0, tip: text("tip"), starter: text("starter") };
  if (!leg.task || leg.minutes < 1) return Response.json({ error: "Say which task it is." }, { status: 400 });
  if (!hasClaude()) return Response.json({ script: null });
  try {
    return Response.json({ script: await writeCoachScript(leg) });
  } catch (e) {
    console.error("Coach lines failed:", e instanceof Error ? e.message : e);
    return Response.json({ script: null });
  }
}

export const OPTIONS = preflight;
export const POST = withCors(handle);
