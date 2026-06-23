import { describe, expect, it } from "vitest";
import {
  calculateGoalPriority,
  calculateHabitPriority,
  calculateInsightPriority,
  calculateTaskPriority,
  getCriticalHabit,
  getPriorityLevel,
  getTopPriorityGoal,
  sortTasksByPriority
} from "@/lib/priority/priority-engine";
import { makeState } from "@/tests/utils/state";

describe("priority engine", () => {
  it("maps priority levels", () => {
    expect(getPriorityLevel(90)).toBe("CRITICAL");
    expect(getPriorityLevel(70)).toBe("HIGH");
    expect(getPriorityLevel(50)).toBe("MEDIUM");
    expect(getPriorityLevel(20)).toBe("LOW");
  });

  it("scores high-priority linked tasks above low unlinked tasks", () => {
    const state = makeState();
    const goal = {
      id: "goal-1",
      title: "Important goal",
      category: "career" as const,
      lifeArea: "Career" as const,
      timeframe: "monthly" as const,
      progress: 10,
      completed: false,
      createdAt: "2026-05-01T00:00:00.000Z",
      updatedAt: "2026-05-01T00:00:00.000Z"
    };
    const high = {
      ...state.tasks[0],
      id: "high",
      title: "High",
      priority: "high" as const,
      goalId: goal.id,
      completed: false
    };
    const low = {
      ...state.tasks[0],
      id: "low",
      title: "Low",
      priority: "low" as const,
      goalId: undefined,
      completed: false
    };
    const nextState = { ...state, goals: [goal], tasks: [low, high] };

    expect(calculateTaskPriority(high, nextState)).toBeGreaterThan(
      calculateTaskPriority(low, nextState)
    );
    expect(sortTasksByPriority(nextState.tasks, nextState)[0].id).toBe("high");
  });

  it("prioritizes goals with no linked tasks", () => {
    const state = makeState();
    const goal = {
      id: "goal-1",
      title: "Neglected",
      category: "learning" as const,
      lifeArea: "Learning" as const,
      timeframe: "monthly" as const,
      progress: 0,
      completed: false,
      createdAt: "2026-05-01T00:00:00.000Z",
      updatedAt: "2026-05-01T00:00:00.000Z"
    };
    const nextState = { ...state, goals: [goal], tasks: [] };

    expect(calculateGoalPriority(goal, nextState)).toBeGreaterThan(40);
    expect(getTopPriorityGoal(nextState)?.id).toBe(goal.id);
  });

  it("detects habit streak risk and neglect", () => {
    const state = makeState();
    const habit = {
      ...state.habits[0],
      completedToday: false,
      streak: 3,
      lastCompletedAt: "2026-05-01T00:00:00.000Z",
      active: true
    };
    const nextState = { ...state, habits: [habit] };

    expect(calculateHabitPriority(habit, nextState)).toBeGreaterThan(60);
    expect(getCriticalHabit(nextState)?.id).toBe(habit.id);
  });

  it("scores insight priority from unread and existing priority metadata", () => {
    const state = makeState();
    const insight = {
      id: "i",
      type: "coach" as const,
      title: "Coach",
      message: "Message",
      recommendations: [],
      confidence: 0.8,
      safetyStatus: "safe" as const,
      read: false,
      dismissed: false,
      createdAt: "2026-05-20T00:00:00.000Z",
      sourceAgent: "test",
      priority: "high" as const,
      priorityScore: 80
    };

    expect(calculateInsightPriority(insight, state)).toBeGreaterThan(60);
  });

  it("handles empty state edge cases", () => {
    const state = { ...makeState(), tasks: [], habits: [], goals: [] };

    expect(getTopPriorityGoal(state)).toBeNull();
    expect(getCriticalHabit(state)).toBeNull();
    expect(sortTasksByPriority([], state)).toEqual([]);
  });
});
