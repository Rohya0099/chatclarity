import { describe, expect, it } from "vitest";
import {
  clearAIRequestLogs,
  createAIRequestLog,
  getRecentAIRequestLogs,
  saveAIRequestLog
} from "@/lib/ai/audit/ai-request-audit";
import { makeState } from "@/tests/utils/state";

describe("AI request audit", () => {
  it("stores metadata only", () => {
    const log = createAIRequestLog({
      requestId: "r1",
      actionType: "daily_coach",
      provider: "fake-provider",
      contextCategoriesUsed: ["profile", "tasks"],
      estimatedTokens: 22,
      simulatedCost: 0.0001,
      status: "completed"
    });
    const state = saveAIRequestLog(makeState(), log);
    const serialized = JSON.stringify(state.aiRequestLogs);

    expect(getRecentAIRequestLogs(state)).toHaveLength(1);
    expect(serialized).not.toContain("activeTasks");
    expect(serialized).not.toContain("localStorage");
  });

  it("clears logs", () => {
    const state = saveAIRequestLog(
      makeState(),
      createAIRequestLog({
        requestId: "r1",
        actionType: "daily_coach",
        provider: "mock-local",
        contextCategoriesUsed: [],
        status: "completed"
      })
    );

    expect(clearAIRequestLogs(state).aiRequestLogs).toEqual([]);
  });
});
