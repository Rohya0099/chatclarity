import { getPlanExecutionSummary } from "@/lib/action-plan/action-plan-tracking";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type PlanFeedbackAnalysis = {
  successRate: number;
  bestPatterns: string[];
  weakPatterns: string[];
  hints: string[];
  recommendedTaskLimit: number;
  recommendedHabitLimit: number;
  shortenWeeklyNotes: boolean;
  highPriorityBias: boolean;
};

export function getPlanSuccessRate(state: NexusLocalState): number {
  const plans = state.actionPlans ?? [];
  if (!plans.length) {
    return 0;
  }

  const total = plans.reduce((sum, plan) => {
    return sum + (plan.successScore ?? getPlanExecutionSummary(plan, state).successScore);
  }, 0);

  return Math.round(total / plans.length);
}

export function getBestPlanPatterns(state: NexusLocalState): string[] {
  const plans = state.actionPlans ?? [];
  const highSuccess = plans.filter((plan) =>
    (plan.successScore ?? getPlanExecutionSummary(plan, state).successScore) >= 75
  );
  const taskLightWins = highSuccess.filter((plan) => plan.totalTaskCount && plan.totalTaskCount <= 3).length;
  const habitWins = highSuccess.filter((plan) => (plan.completedHabitCount ?? 0) > 0).length;
  const highPriorityWins = highSuccess.filter((plan) =>
    plan.lessons?.some((lesson) => /priority|focus|small/i.test(lesson))
  ).length;

  return [
    taskLightWins ? "Smaller task lists tend to work." : "",
    habitWins ? "Habit-based plans show useful follow-through." : "",
    highPriorityWins ? "Focused high-priority execution is a positive pattern." : ""
  ].filter(Boolean);
}

export function getWeakPlanPatterns(state: NexusLocalState): string[] {
  const reviews = state.planReviews ?? [];
  const plans = state.actionPlans ?? [];
  const lowSuccess = plans.filter((plan) =>
    (plan.successScore ?? getPlanExecutionSummary(plan, state).successScore) < 40
  );
  const overloaded = lowSuccess.filter((plan) => (plan.totalTaskCount ?? plan.generatedTaskIds.length) >= 4).length;
  const abandonedWeekly = plans.filter((plan) => plan.status === "abandoned" && plan.weeklyPlanId).length;
  const healthBlocks = reviews.filter((review) => /health|sleep|energy|workout|fitness/i.test(review.lesson + " " + review.whatBlockedYou)).length;

  return [
    overloaded ? "Overloaded plans are more likely to stall." : "",
    abandonedWeekly ? "Weekly plans may need shorter notes and clearer priorities." : "",
    healthBlocks ? "Health plans may need smaller daily habits." : ""
  ].filter(Boolean);
}

export function getPlanFeedbackHints(state: NexusLocalState): string[] {
  const successRate = getPlanSuccessRate(state);
  const best = getBestPlanPatterns(state);
  const weak = getWeakPlanPatterns(state);
  const hints = [...best, ...weak];

  if (!hints.length && successRate === 0) {
    return ["Start with a light plan until NEXUS has more execution feedback."];
  }

  if (successRate < 45) {
    hints.unshift("Reduce task count and make the next plan lighter.");
  } else if (successRate >= 75) {
    hints.unshift("You can handle a fuller plan with more high-priority tasks.");
  }

  return Array.from(new Set(hints)).slice(0, 5);
}

export function analyzePlanFeedback(state: NexusLocalState): PlanFeedbackAnalysis {
  const successRate = getPlanSuccessRate(state);
  const weakPatterns = getWeakPlanPatterns(state);
  const bestPatterns = getBestPlanPatterns(state);
  const lowerSuccess = successRate > 0 && successRate < 45;
  const strongSuccess = successRate >= 75;
  const habitPattern = bestPatterns.some((pattern) => /Habit/i.test(pattern));

  return {
    successRate,
    bestPatterns,
    weakPatterns,
    hints: getPlanFeedbackHints(state),
    recommendedTaskLimit: lowerSuccess ? 2 : strongSuccess ? 5 : 3,
    recommendedHabitLimit: lowerSuccess ? 1 : strongSuccess || habitPattern ? 3 : 2,
    shortenWeeklyNotes: weakPatterns.some((pattern) => /Weekly/i.test(pattern)),
    highPriorityBias: strongSuccess
  };
}
