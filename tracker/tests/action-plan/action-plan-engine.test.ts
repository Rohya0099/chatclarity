import { describe, expect, it } from "vitest";
import {
  applyActionPlan,
  generateActionPlan,
  type GeneratedActionPlan
} from "@/lib/action-plan/action-plan-engine";
import { runDecisionAnalysis } from "@/lib/decision/decision-engine";
import { makeState } from "@/tests/utils/state";
import type { NexusLocalState } from "@/lib/types/nexus-types";

function stateWithConsent(): NexusLocalState {
  const state = makeState();
  return {
    ...state,
    aiConsent: {
      ...state.aiConsent!,
      allowedContextCategories: {
        profile: true,
        tasks: true,
        habits: true,
        goals: true,
        history: true,
        reviews: true,
        lifeAreas: true
      }
    }
  };
}

describe("action plan engine", () => {
  it("generates a valid non-empty plan from a decision result", () => {
    const state = stateWithConsent();
    const decision = runDecisionAnalysis(state, "Should I focus on fitness this week?");
    const plan = generateActionPlan(decision, state, "decision-1");

    expect(plan.title).toBeTruthy();
    expect(plan.summary).toBeTruthy();
    expect(plan.tasks.length).toBeGreaterThan(0);
    expect(plan.habits.length).toBeGreaterThan(0);
    expect(plan.weeklyPlan.focus).toBeTruthy();
    expect(plan.weeklyPlan.priorities.length).toBeGreaterThan(0);
  });

  it("respects task and habit limits", () => {
    const state = stateWithConsent();
    const decision = {
      ...runDecisionAnalysis(state, "Should I change my routine?"),
      nextSteps: [
        "Step one",
        "Step two",
        "Step three",
        "Step four",
        "Step five",
        "Step six"
      ]
    };
    const plan = generateActionPlan(decision, state);

    expect(plan.tasks.length).toBeLessThanOrEqual(5);
    expect(plan.habits.length).toBeLessThanOrEqual(3);
  });

  it("applies a plan only through explicit apply and preserves existing data", () => {
    const state = stateWithConsent();
    const decision = runDecisionAnalysis(state, "Should I study a new skill?");
    const plan = generateActionPlan(decision, state, "decision-2");
    const applied = applyActionPlan(state, plan);

    expect(state.tasks.length).toBeLessThan(applied.tasks.length);
    expect(state.habits.length).toBeLessThan(applied.habits.length);
    expect(applied.weeklyPlans.length).toBeGreaterThan(0);
    expect(applied.actionPlans).toHaveLength(1);
    expect(applied.actionPlans?.[0].decisionId).toBe("decision-2");
  });

  it("avoids duplicate tasks and habits when applying", () => {
    const state = stateWithConsent();
    const duplicateTaskTitle = state.tasks[0]?.title ?? "Existing task";
    const duplicateHabitTitle = state.habits[0]?.title ?? "Existing habit";
    const plan: GeneratedActionPlan = {
      id: "action-plan-test",
      title: "Duplicate Test",
      summary: "Check duplicate prevention.",
      decisionId: "decision-3",
      decisionType: "productivity",
      feedbackHints: [],
      tasks: [
        { title: duplicateTaskTitle, priority: "high" },
        { title: "Unique approved task", priority: "medium" }
      ],
      habits: [
        { title: duplicateHabitTitle, recurrence: "daily" },
        { title: "Unique approved habit", recurrence: "daily" }
      ],
      weeklyPlan: {
        focus: "Duplicate prevention",
        priorities: ["Unique approved task"],
        notes: "Only unique items should be inserted."
      }
    };
    const applied = applyActionPlan(state, plan);

    expect(applied.tasks.filter((task) => task.title === duplicateTaskTitle)).toHaveLength(1);
    expect(applied.habits.filter((habit) => habit.title === duplicateHabitTitle)).toHaveLength(1);
    expect(applied.tasks.some((task) => task.title === "Unique approved task")).toBe(true);
    expect(applied.habits.some((habit) => habit.title === "Unique approved habit")).toBe(true);
  });

  it("caps stored action plan records at ten", () => {
    let state = stateWithConsent();
    const decision = runDecisionAnalysis(state, "Should I apply to more jobs?");

    for (let index = 0; index < 12; index += 1) {
      const plan = generateActionPlan(decision, state, `decision-${index}`);
      state = applyActionPlan(state, { ...plan, id: `plan-${index}` });
    }

    expect(state.actionPlans).toHaveLength(10);
    expect(state.actionPlans?.[0].id).toBe("plan-11");
  });
});
