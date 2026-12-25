import type { Leg } from "../types";

export interface PlanRequest {
  goal: string;
  minutesPerDay: number;
  daysPerWeek: number;
  /** How long they're giving the whole dream. */
  months: number;
}

export type PlannedLeg = Omit<Leg, "id" | "goalId">;

export interface GoalPlan {
  title: string;
  /** Present tense, first person. */
  statement: string;
  category: string;
  legs: PlannedLeg[];
  /** One line per week, for the first four weeks. */
  milestones: string[];
  /** Three big stops between week four and the goal itself. */
  road: string[];
  /** Something worth saying before the bet goes on, if anything. */
  note: string | null;
  /** Who wrote it: Claude, or the app's built-in templates. */
  source: "claude" | "template";
}

/** Anything that can turn a goal into a plan. */
export interface Planner {
  plan(req: PlanRequest): Promise<GoalPlan>;
}
