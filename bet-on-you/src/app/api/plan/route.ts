import { mockPlanner } from "@/lib/ai/mock-planner";
import type { Planner } from "@/lib/ai/types";

/**
 * Goal in, plan out. To use a real model, write another `Planner` and swap it in
 * here: the API key stays on the server and no screen has to change.
 */
const planner: Planner = mockPlanner;

const bad = (error: string) => Response.json({ error }, { status: 400 });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const goal = typeof body?.goal === "string" ? body.goal.trim() : "";
  const minutesPerDay = Number(body?.minutesPerDay);
  const daysPerWeek = Number(body?.daysPerWeek);

  if (goal.length < 3 || goal.length > 300) return bad("Describe your goal in 3 to 300 characters.");
  if (!(minutesPerDay >= 10 && minutesPerDay <= 240)) return bad("Pick between 10 and 240 minutes a day.");
  if (!Number.isInteger(daysPerWeek) || daysPerWeek < 3 || daysPerWeek > 7) return bad("Pick 3 to 7 days a week.");

  return Response.json(await planner.plan({ goal, minutesPerDay, daysPerWeek }));
}
