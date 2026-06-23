import { describe, expect, it } from "vitest";
import { runAITrigger } from "@/lib/ai/triggers/ai-triggers";
import { generateWeeklyDebrief } from "@/lib/ai/insights/weekly-debrief";
import { makeState } from "@/tests/utils/state";

describe("weekly debrief", () => {
  it("generates weekly debrief content", () => {
    const debrief = generateWeeklyDebrief(makeState());

    expect(debrief.title).toBe("Weekly Debrief");
    expect(debrief.message).toContain("Weekly average");
  });

  it("prevents duplicate weekly trigger runs", () => {
    const state = {
      ...makeState(),
      localAIEnabled: true,
      aiProactive: {
        enabled: true,
        morningBrief: false,
        weeklyDebrief: true,
        dailyCoach: false
      }
    };
    const first = runAITrigger(state, "onDashboardLoad");
    const second = runAITrigger(first, "onDashboardLoad");

    expect(first.aiInsights.length).toBe(1);
    expect(second.aiInsights.length).toBe(1);
    expect(second.aiTriggerMeta?.lastWeeklyDebrief).toBeTruthy();
  });
});
