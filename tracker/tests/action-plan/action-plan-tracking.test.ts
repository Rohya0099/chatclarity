import { describe, expect, it } from "vitest";
import {
  calculateActionPlanProgress,
  calculateActionPlanSuccessScore,
  getActiveActionPlans,
  getPlanExecutionSummary
} from "@/lib/action-plan/action-plan-tracking";
import { applyActionPlan, generateActionPlan } from "@/lib/action-plan/action-plan-engine";
import { runDecisionAnalysis } from "@/lib/decision/decision-engine";
import { createInitialState, saveNexusState, getNexusState, clearNexusState } from "@/lib/storage/local-storage";
import { makeProfile, makeState } from "@/tests/utils/state";
import type { ActionPlanRecord, NexusLocalState } from "@/lib/types/nexus-types";

function appliedState(): NexusLocalState {
  const state = makeState();
  const decision = runDecisionAnalysis(state, "Should I change my routine?");
  return applyActionPlan(state, generateActionPlan(decision, state, "decision-track"));
}

describe("action plan tracking", () => {
  it("calculates progress and success score from generated task and habit ids", () => {
    const state = appliedState();
    const plan = state.actionPlans![0];
    const completedTaskId = plan.generatedTaskIds[0];
    const completedHabitId = plan.generatedHabitIds[0];
    const nextState = {
      ...state,
      tasks: state.tasks.map((task) => task.id === completedTaskId ? { ...task, completed: true } : task),
      habits: state.habits.map((habit) => habit.id === completedHabitId ? { ...habit, completedToday: true } : habit)
    };

    const progress = calculateActionPlanProgress(plan, nextState);
    const score = calculateActionPlanSuccessScore(plan, nextState);

    expect(progress.completedTaskCount).toBe(1);
    expect(progress.completedHabitCount).toBe(1);
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("suggests completed when score is high", () => {
    const state = appliedState();
    const plan = state.actionPlans![0];
    const nextState = {
      ...state,
      tasks: state.tasks.map((task) => plan.generatedTaskIds.includes(task.id) ? { ...task, completed: true } : task),
      habits: state.habits.map((habit) => plan.generatedHabitIds.includes(habit.id) ? { ...habit, completedToday: true } : habit),
      planReviews: [{
        id: "review-1",
        planId: plan.id,
        date: "2026-05-21",
        result: "worked" as const,
        lesson: "Small plan worked.",
        createdAt: "2026-05-21T00:00:00.000Z"
      }]
    };

    expect(getPlanExecutionSummary(plan, nextState).statusSuggestion).toBe("completed");
  });

  it("handles missing task and habit ids without crashing", () => {
    const state = makeState();
    const plan: ActionPlanRecord = {
      id: "missing",
      title: "Missing ids",
      createdAt: "2026-05-01T00:00:00.000Z",
      status: "active",
      generatedTaskIds: ["deleted-task"],
      generatedHabitIds: ["deleted-habit"],
      lessons: []
    };

    const summary = getPlanExecutionSummary(plan, { ...state, actionPlans: [plan] });

    expect(summary.totalTaskCount).toBe(0);
    expect(summary.totalHabitCount).toBe(0);
    expect(summary.successScore).toBe(0);
  });

  it("migrates old action plans safely from localStorage", () => {
    clearNexusState();
    const state = createInitialState(makeProfile());
    saveNexusState({
      ...state,
      actionPlans: [{ id: "old-plan", title: "Old Plan", createdAt: "2026-05-20T00:00:00.000Z" } as ActionPlanRecord]
    });

    const stored = getNexusState();

    expect(stored?.actionPlans?.[0].status).toBe("approved");
    expect(stored?.actionPlans?.[0].generatedTaskIds).toEqual([]);
  });

  it("returns active action plans only", () => {
    const state = {
      ...makeState(),
      actionPlans: [
        { id: "a", title: "Active", createdAt: "2026-05-21T00:00:00.000Z", status: "active" as const, generatedTaskIds: [], generatedHabitIds: [], lessons: [] },
        { id: "c", title: "Complete", createdAt: "2026-05-21T00:00:00.000Z", status: "completed" as const, generatedTaskIds: [], generatedHabitIds: [], lessons: [] }
      ]
    };

    expect(getActiveActionPlans(state)).toHaveLength(1);
  });
});
