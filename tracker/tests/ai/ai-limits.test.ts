import { describe, expect, it } from "vitest";
import { canRunAIRequest, recordAIUsage } from "@/lib/ai/limits/ai-limits";
import type { AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";
import { makeState } from "@/tests/utils/state";

const response: AIProviderResponse = {
  requestId: "r",
  provider: "fake-provider",
  estimatedTokens: 100,
  simulatedCost: 0.001,
  createdAt: "2026-05-20T00:00:00.000Z",
  output: {
    id: "o",
    type: "coach",
    title: "Test",
    message: "Test",
    recommendations: [],
    confidence: 1,
    safetyStatus: "safe",
    createdAt: "2026-05-20T00:00:00.000Z",
    sourceAgent: "test"
  }
};

describe("AI limits", () => {
  it("allows mock local without limits", () => {
    const state = makeState();
    state.aiUsage!.fakeProviderRequestsToday = 99;
    expect(canRunAIRequest(state, "daily_coach", "mock-local").allowed).toBe(true);
  });

  it("limits fake provider requests", () => {
    const state = makeState();
    state.aiUsage!.fakeProviderRequestsToday = 5;
    expect(canRunAIRequest(state, "daily_coach", "fake-provider").allowed).toBe(false);
  });

  it("records fake provider usage", () => {
    const state = recordAIUsage(makeState(), response, "decision_support");
    expect(state.aiUsage?.fakeProviderRequestsToday).toBe(1);
    expect(state.aiUsage?.decisionRequestsToday).toBe(1);
    expect(state.aiUsage?.estimatedTokensToday).toBe(100);
  });
});
