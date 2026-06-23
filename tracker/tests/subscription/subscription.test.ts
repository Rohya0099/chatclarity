import { describe, expect, it } from "vitest";
import { canRunAIRequest, recordAIUsage } from "@/lib/ai/limits/ai-limits";
import {
  canUseAdvancedInsights,
  canUseRealAI,
  getRealAIUsageRemaining,
  getSubscriptionLimits,
  isProUser,
  upgradeToPro
} from "@/lib/subscription/subscription-gate";
import { makeState } from "@/tests/utils/state";
import type { AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";

const realResponse: AIProviderResponse = {
  requestId: "r",
  provider: "real-provider",
  estimatedTokens: 100,
  simulatedCost: 0.001,
  createdAt: "2026-05-21T00:00:00.000Z",
  output: {
    id: "o",
    type: "coach",
    title: "Test",
    message: "Test",
    recommendations: [],
    confidence: 1,
    safetyStatus: "safe",
    createdAt: "2026-05-21T00:00:00.000Z",
    sourceAgent: "real-provider"
  }
};

describe("subscription gates", () => {
  it("defaults to free limits", () => {
    const state = makeState();

    expect(isProUser(state)).toBe(false);
    expect(getSubscriptionLimits(state).realAICallsPerDay).toBe(5);
    expect(canUseAdvancedInsights(state)).toBe(false);
  });

  it("upgrades locally to demo pro", () => {
    const upgraded = upgradeToPro(makeState());

    expect(isProUser(upgraded)).toBe(true);
    expect(upgraded.subscription?.startedAt).toBeTruthy();
    expect(getSubscriptionLimits(upgraded).realAICallsPerDay).toBe(50);
    expect(canUseAdvancedInsights(upgraded)).toBe(true);
  });

  it("limits free real AI after five calls", () => {
    const state = makeState();
    state.aiUsage!.realProviderRequestsToday = 5;

    expect(canUseRealAI(state)).toBe(false);
    expect(canRunAIRequest(state, "daily_coach", "real-provider", 100).allowed).toBe(false);
  });

  it("allows pro users higher real AI limits", () => {
    const state = upgradeToPro(makeState());
    state.aiUsage!.realProviderRequestsToday = 20;

    expect(canUseRealAI(state)).toBe(true);
    expect(getRealAIUsageRemaining(state)).toBe(30);
    expect(canRunAIRequest(state, "daily_coach", "real-provider", 100).allowed).toBe(true);
  });

  it("records real provider usage and cost", () => {
    const state = recordAIUsage(makeState(), realResponse, "decision_support");

    expect(state.aiUsage?.realProviderRequestsToday).toBe(1);
    expect(state.aiUsage?.decisionRequestsToday).toBe(1);
    expect(state.aiUsage?.realCostToday).toBe(0.001);
  });
});
