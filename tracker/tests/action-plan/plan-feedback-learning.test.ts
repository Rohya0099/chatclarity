import { describe, expect, it } from "vitest";
import {
  analyzePlanFeedback,
  getBestPlanPatterns,
  getPlanFeedbackHints,
  getPlanSuccessRate,
  getWeakPlanPatterns
} from "@/lib/action-plan/plan-feedback-learning";
import { generateActionPlan } from "@/lib/action-plan/action-plan-engine";
import { runDecisionAnalysis } from "@/lib/decision/decision-engine";
import { makeState } from "@/tests/utils/state";
import type { ActionPlanRecord, NexusLocalState } from "@/lib/types/nexus-types";

function plan(id: string, successScore: number, taskCount: number, status: ActionPlanRecord["status"] = "completed"): ActionPlanRecord {
  return {
    id,
    title: `Plan ${id}`,
    createdAt: "2026-05-20T00:00:00.000Z",
    status,
    generatedTaskIds: Array.from({ length: taskCount }, (_, index) => `${id}-task-${index}`),
    generatedHabitIds: [`${id}-habit`],
    weeklyPlanId: `${id}-week`,
    successScore,
    completedTaskCount: Math.round(taskCount * successScore / 100),
    totalTaskCount: taskCount,
    completedHabitCount: successScore >= 75 ? 1 : 0,
    totalHabitCount: 1,
    lessons: successScore >= 75 ? ["Small priority focus worked."] : ["Too many tasks blocked me."]
  };
}

describe("plan feedback learning", () => {
  it("calculates plan success rate", () => {
    const state = { ...makeState(), actionPlans: [plan("a", 80, 2), plan("b", 40, 4)] };

    expect(getPlanSuccessRate(state)).toBe(60);
  });

  it("detects best and weak patterns", () => {
    const state: NexusLocalState = {
      ...makeState(),
      actionPlans: [plan("win", 85, 2), plan("loss", 20, 5, "abandoned")],
      planReviews: [{
        id: "review-health",
        planId: "loss",
        date: "2026-05-21",
        result: "did_not_work",
        lesson: "Health plan failed because sleep and energy were low.",
        whatBlockedYou: "fitness plan too big",
        createdAt: "2026-05-21T00:00:00.000Z"
      }]
    };

    expect(getBestPlanPatterns(state).join(" ")).toContain("Smaller task lists");
    expect(getWeakPlanPatterns(state).join(" ")).toContain("Overloaded");
    expect(getPlanFeedbackHints(state).length).toBeGreaterThan(0);
  });

  it("adapts future plan generation after weak feedback", () => {
    const state = { ...makeState(), actionPlans: [plan("loss-1", 10, 5), plan("loss-2", 20, 5)] };
    const decision = {
      ...runDecisionAnalysis(state, "Should I change my routine?"),
      nextSteps: ["one", "two", "three", "four", "five"]
    };
    const planDraft = generateActionPlan(decision, state);

    expect(analyzePlanFeedback(state).recommendedTaskLimit).toBe(2);
    expect(planDraft.tasks.length).toBeLessThanOrEqual(2);
    expect(planDraft.habits.length).toBeLessThanOrEqual(1);
    expect(planDraft.feedbackHints[0]).toContain("Reduce task count");
  });

  it("adapts future plan generation after strong feedback", () => {
    const state = { ...makeState(), actionPlans: [plan("win-1", 90, 2), plan("win-2", 80, 3)] };
    const decision = {
      ...runDecisionAnalysis(state, "Should I apply to more jobs?"),
      nextSteps: ["one", "two", "three", "four", "five"]
    };
    const planDraft = generateActionPlan(decision, state);

    expect(analyzePlanFeedback(state).recommendedTaskLimit).toBe(5);
    expect(planDraft.tasks.length).toBeGreaterThanOrEqual(4);
    expect(planDraft.tasks[0].priority).toBe("high");
  });
});
