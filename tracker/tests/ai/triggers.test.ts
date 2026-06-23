import { describe, expect, it } from "vitest";
import { runAITrigger, shouldRunTrigger } from "@/lib/ai/triggers/ai-triggers";
import { makeState } from "@/tests/utils/state";

function proactiveState() {
  return {
    ...makeState(),
    localAIEnabled: true,
    aiProactive: {
      enabled: true,
      morningBrief: true,
      weeklyDebrief: true,
      dailyCoach: true
    }
  };
}

describe("AI triggers", () => {
  it("does not run when proactive AI is disabled", () => {
    const state = makeState();

    expect(shouldRunTrigger(state, "onDashboardLoad")).toBe(false);
    expect(runAITrigger(state, "onDashboardLoad").aiInsights).toEqual([]);
  });

  it("runs dashboard trigger once and prevents duplicates", () => {
    const first = runAITrigger(proactiveState(), "onDashboardLoad");
    const second = runAITrigger(first, "onDashboardLoad");

    expect(first.aiInsights.length).toBeGreaterThan(0);
    expect(second.aiInsights).toHaveLength(first.aiInsights.length);
    expect(second.aiTriggerMeta?.lastMorningBrief).toBeTruthy();
    expect(second.aiTriggerMeta?.lastDailyCoach).toBeTruthy();
  });

  it("runs day-end insight when enabled", () => {
    const state = runAITrigger(proactiveState(), "onDayEndComplete");

    expect(state.aiInsights.some((insight) => insight.title === "Evening Insight")).toBe(true);
  });
});
