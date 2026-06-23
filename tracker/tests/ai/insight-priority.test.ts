import { describe, expect, it } from "vitest";
import { prioritizeInsights } from "@/lib/ai/insights/insight-priority";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import { makeState } from "@/tests/utils/state";

function output(id: string, type: AgentOutput["type"]): AgentOutput {
  return {
    id,
    type,
    title: id,
    message: "message",
    recommendations: ["step"],
    confidence: 0.7,
    safetyStatus: "safe",
    createdAt: "2026-05-20T00:00:00.000Z",
    sourceAgent: "test"
  };
}

describe("insight priority", () => {
  it("adds priority metadata and sorts high to low", () => {
    const state = makeState();
    state.habits = state.habits.map((habit) => ({ ...habit, completedToday: false }));
    const prioritized = prioritizeInsights(state, [
      output("weekly", "weekly"),
      output("brief", "brief")
    ]);

    expect(prioritized[0].priorityScore).toBeGreaterThanOrEqual(prioritized[1].priorityScore);
    expect(prioritized[0].priority).toMatch(/high|medium|low/);
    expect(prioritized[0].whyThisMatters).toBeTruthy();
  });
});
