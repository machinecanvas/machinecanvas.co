import type { Leg } from "../types";

export interface PlanRequest {
  goal: string;
  minutesPerDay: number;
  daysPerWeek: number;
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
  /** Something worth saying before the bet goes on, if anything. */
  note: string | null;
}

/** Anything that can turn a goal into a plan. Swap the mock for a real model here. */
export interface Planner {
  plan(req: PlanRequest): Promise<GoalPlan>;
}
