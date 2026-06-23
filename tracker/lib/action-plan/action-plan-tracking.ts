import { getTodayKey } from "@/lib/history/daily-history";
import type { ActionPlanRecord, NexusLocalState } from "@/lib/types/nexus-types";

export type ActionPlanStatusSuggestion =
  | "completed"
  | "active"
  | "at_risk"
  | "abandoned_suggested";

export type ActionPlanExecutionSummary = {
  planId: string;
  title: string;
  successScore: number;
  completedTaskCount: number;
  totalTaskCount: number;
  completedHabitCount: number;
  totalHabitCount: number;
  statusSuggestion: ActionPlanStatusSuggestion;
  message: string;
};

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function daysSince(value: string | undefined): number {
  if (!value) return 0;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return 0;
  return Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
}

export function calculateActionPlanProgress(plan: ActionPlanRecord, state: NexusLocalState) {
  const taskIds = new Set(plan.generatedTaskIds ?? []);
  const habitIds = new Set(plan.generatedHabitIds ?? []);
  const trackedTasks = state.tasks.filter((task) => taskIds.has(task.id));
  const trackedHabits = state.habits.filter((habit) => habitIds.has(habit.id));
  const completedTaskCount = trackedTasks.filter((task) => task.completed).length;
  const completedHabitCount = trackedHabits.filter((habit) => habit.completedToday).length;

  return {
    completedTaskCount,
    totalTaskCount: trackedTasks.length,
    completedHabitCount,
    totalHabitCount: trackedHabits.length,
    reviewCompleted: Boolean(
      plan.reviewId || state.planReviews?.some((review) => review.planId === plan.id)
    ),
    weeklyPlanActive: Boolean(
      plan.weeklyPlanId && state.weeklyPlans.some((weeklyPlan) => weeklyPlan.id === plan.weeklyPlanId)
    )
  };
}

export function calculateActionPlanSuccessScore(
  plan: ActionPlanRecord,
  state: NexusLocalState
): number {
  const progress = calculateActionPlanProgress(plan, state);
  const taskScore = progress.totalTaskCount
    ? (progress.completedTaskCount / progress.totalTaskCount) * 50
    : 0;
  const habitScore = progress.totalHabitCount
    ? (progress.completedHabitCount / progress.totalHabitCount) * 30
    : 0;
  const weeklyReviewScore =
    (progress.weeklyPlanActive ? 10 : 0) + (progress.reviewCompleted ? 10 : 0);

  return clampScore(taskScore + habitScore + weeklyReviewScore);
}

export function getPlanExecutionSummary(
  plan: ActionPlanRecord,
  state: NexusLocalState
): ActionPlanExecutionSummary {
  const progress = calculateActionPlanProgress(plan, state);
  const successScore = calculateActionPlanSuccessScore(plan, state);
  const age = daysSince(plan.appliedAt ?? plan.createdAt);
  const statusSuggestion: ActionPlanStatusSuggestion =
    successScore >= 80
      ? "completed"
      : successScore < 20 && age >= 14
        ? "abandoned_suggested"
        : successScore < 40 && age >= 7
          ? "at_risk"
          : "active";
  const message =
    statusSuggestion === "completed"
      ? "This plan is working well. Consider marking it completed after review."
      : statusSuggestion === "abandoned_suggested"
        ? "This plan may need a reset. Consider reviewing what blocked it."
        : statusSuggestion === "at_risk"
          ? "This plan is at risk. A smaller next step may help."
          : "This plan is still active. Keep watching the task and habit signals.";

  return {
    planId: plan.id,
    title: plan.title,
    successScore,
    completedTaskCount: progress.completedTaskCount,
    totalTaskCount: progress.totalTaskCount,
    completedHabitCount: progress.completedHabitCount,
    totalHabitCount: progress.totalHabitCount,
    statusSuggestion,
    message
  };
}

export function getActiveActionPlans(state: NexusLocalState): ActionPlanRecord[] {
  return (state.actionPlans ?? []).filter((plan) =>
    plan.status === "approved" || plan.status === "active"
  );
}

export function getCompletedActionPlans(state: NexusLocalState): ActionPlanRecord[] {
  return (state.actionPlans ?? []).filter((plan) => plan.status === "completed");
}

export function updateActionPlanReview(
  state: NexusLocalState,
  planId: string,
  patch: Partial<ActionPlanRecord>
): NexusLocalState {
  return {
    ...state,
    actionPlans: (state.actionPlans ?? []).map((plan) =>
      plan.id === planId
        ? {
            ...plan,
            ...patch,
            lessons: patch.lessons ?? plan.lessons ?? []
          }
        : plan
    ),
    updatedAt: new Date().toISOString()
  };
}

export function getTodayPlanReviewDate(): string {
  return getTodayKey();
}
