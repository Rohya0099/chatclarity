import { describe, expect, it } from "vitest";
import { calculateGoalAlignmentPercent, inferLifeAreaFromCategory } from "@/lib/goals/goal-utils";
import { createGoalProgressLog } from "@/lib/goals/goal-history";
import type { Goal } from "@/lib/types/nexus-types";

const goal: Goal = {
  id: "g1",
  title: "Career goal",
  category: "career",
  lifeArea: "Career",
  timeframe: "monthly",
  progress: 10,
  completed: false,
  createdAt: "2026-05-20T00:00:00.000Z",
  updatedAt: "2026-05-20T00:00:00.000Z"
};

describe("goal utilities", () => {
  it("infers life area from category", () => {
    expect(inferLifeAreaFromCategory("career")).toBe("Career");
    expect(inferLifeAreaFromCategory("personal")).toBe("Discipline");
  });

  it("calculates goal alignment", () => {
    expect(calculateGoalAlignmentPercent([])).toBe(0);
    expect(calculateGoalAlignmentPercent([
      { id: "t1", title: "A", completed: false, priority: "low", personaCategory: "Student", xpValue: 10, goalId: "g1", createdAt: "", completedAt: null },
      { id: "t2", title: "B", completed: false, priority: "low", personaCategory: "Student", xpValue: 10, createdAt: "", completedAt: null }
    ])).toBe(50);
  });

  it("does not log unchanged progress", () => {
    expect(createGoalProgressLog(goal, 10, 10)).toBeNull();
    expect(createGoalProgressLog(goal, 10, 30)?.newProgress).toBe(30);
  });
});
