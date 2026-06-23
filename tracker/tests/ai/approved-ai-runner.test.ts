import { describe, expect, it } from "vitest";
import { runApprovedAIRequest } from "@/lib/ai/approved-ai-runner";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { makeState } from "@/tests/utils/state";

function consentedState() {
  const state = makeState();
  return {
    ...state,
    aiConsent: {
      ...state.aiConsent!,
      realAIEnabled: true,
      consentAcceptedAt: "2026-05-20T00:00:00.000Z",
      providerMode: "fake-provider" as const,
      allowedContextCategories: {
        profile: true,
        tasks: true,
        habits: false,
        goals: false,
        history: false,
        reviews: false,
        lifeAreas: false
      }
    }
  };
}

describe("approved AI runner", () => {
  it("blocks fake provider when consent is disabled", async () => {
    const state = makeState();
    const result = await runApprovedAIRequest({
      actionType: "daily_coach",
      state,
      approvedContext: buildConsentFilteredAIContext(state, state.aiConsent)
    });

    expect(result.output.safetyStatus).toBe("blocked");
    expect(result.state.aiRequestLogs?.[0].status).toBe("blocked");
  });

  it("runs fake provider with matching approved context", async () => {
    const state = consentedState();
    const result = await runApprovedAIRequest({
      actionType: "daily_coach",
      state,
      approvedContext: buildConsentFilteredAIContext(state, state.aiConsent)
    });

    expect(result.response?.provider).toBe("fake-provider");
    expect(result.state.aiUsage?.fakeProviderRequestsToday).toBe(1);
    expect(result.state.aiRequestLogs?.[0].status).toBe("completed");
  });

  it("blocks tampered approved context", async () => {
    const state = consentedState();
    const context = buildConsentFilteredAIContext(state, state.aiConsent);
    const result = await runApprovedAIRequest({
      actionType: "daily_coach",
      state,
      approvedContext: { ...context, activeTasks: [] }
    });

    expect(result.output.safetyStatus).toBe("blocked");
  });

  it("falls back to mock local when fake provider fails", async () => {
    const state = consentedState();
    const result = await runApprovedAIRequest({
      actionType: "decision_support",
      state,
      userInput: "__fail_fake_provider__",
      approvedContext: buildConsentFilteredAIContext(state, state.aiConsent)
    });

    expect(result.response?.provider).toBe("mock-local");
  });
});
