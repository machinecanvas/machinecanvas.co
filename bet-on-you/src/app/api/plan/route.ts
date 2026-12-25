import { preflight, withCors } from "@/lib/cors";
import { DeclinedError, hasClaude } from "@/lib/ai/claude";
import { claudePlanner } from "@/lib/ai/claude-planner";
import { mockPlanner } from "@/lib/ai/mock-planner";

export const maxDuration = 60;

const fail = (error: string, status = 400) => Response.json({ error }, { status });

/** Goal in, plan out. Claude writes it; the built-in templates step in if it can't be reached. */
async function handle(request: Request) {
  const body = await request.json().catch(() => null);
  const goal = typeof body?.goal === "string" ? body.goal.trim() : "";
  const minutesPerDay = Number(body?.minutesPerDay);
  const daysPerWeek = Number(body?.daysPerWeek);

  if (goal.length < 3 || goal.length > 300) return fail("Describe your goal in 3 to 300 characters.");
  if (!(minutesPerDay >= 10 && minutesPerDay <= 240)) return fail("Pick between 10 and 240 minutes a day.");
  if (!Number.isInteger(daysPerWeek) || daysPerWeek < 3 || daysPerWeek > 7) return fail("Pick 3 to 7 days a week.");

  const req = { goal, minutesPerDay, daysPerWeek };
  if (hasClaude()) {
    try {
      return Response.json(await claudePlanner.plan(req));
    } catch (e) {
      if (e instanceof DeclinedError) {
        return fail(e.message === "refusal" ? "We can't build a plan for that one. Try saying it another way, or pick a different goal." : e.message, 422);
      }
      console.error("Claude plan failed, using a template:", e instanceof Error ? e.message : e);
    }
  }
  return Response.json(await mockPlanner.plan(req));
}

export const OPTIONS = preflight;
export const POST = withCors(handle);
