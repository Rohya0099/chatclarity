import { afterEach, describe, expect, it, vi } from "vitest";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { routeAIProvider } from "@/lib/ai/providers/provider-router";
import { runApprovedAIRequest } from "@/lib/ai/approved-ai-runner";
import { makeState } from "@/tests/utils/state";

function realConsentState() {
  const state = makeState();
  return {
    ...state,
    aiConsent: {
      ...state.aiConsent!,
      realAIEnabled: true,
      consentAcceptedAt: "2026-05-21T00:00:00.000Z",
      providerMode: "real-provider" as const,
      allowedContextCategories: {
        profile: true,
        tasks: true,
        habits: true,
        goals: true,
        history: false,
        reviews: false,
        lifeAreas: false
      }
    }
  };
}

function realProviderResponse(requestId = "r-real") {
  return {
    requestId,
    provider: "real-provider",
    estimatedTokens: 120,
    simulatedCost: 0.0003,
    createdAt: "2026-05-21T00:00:00.000Z",
    output: {
      id: "real-output",
      type: "coach",
      title: "Real AI Response",
      message: "Use one safe next action.",
      recommendations: ["Pick one priority.", "Review before acting."],
      confidence: 0.7,
      safetyStatus: "safe",
      createdAt: "2026-05-21T00:00:00.000Z",
      sourceAgent: "real-provider"
    }
  };
}

describe("real provider connection", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("routes to real provider when consent and provider mode allow it", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(realProviderResponse("r1")), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);
    const state = realConsentState();
    const context = buildConsentFilteredAIContext(state, state.aiConsent);

    const response = await routeAIProvider(
      { actionType: "daily_coach", context, requestId: "r1" },
      state.aiConsent,
      { clientSessionId: "session-r1", subscription: state.subscription }
    );

    expect(response.provider).toBe("real-provider");
    expect(response.output.sourceAgent).toBe("real-provider");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to fake provider when real provider bridge fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 502 })));
    const state = realConsentState();
    const context = buildConsentFilteredAIContext(state, state.aiConsent);

    const response = await routeAIProvider(
      { actionType: "daily_coach", context, requestId: "r2" },
      state.aiConsent,
      { clientSessionId: "session-r2", subscription: state.subscription }
    );

    expect(response.provider).toBe("fake-provider");
    expect(response.fallbackUsed).toBe(true);
  });

  it("does not call real provider without consent", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const state = makeState();
    const response = await routeAIProvider(
      {
        actionType: "daily_coach",
        context: buildConsentFilteredAIContext(state, state.aiConsent),
        requestId: "r3"
      },
      state.aiConsent
    );

    expect(response.provider).toBe("mock-local");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("approved runner blocks real provider when approved context is tampered", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const state = realConsentState();
    const context = buildConsentFilteredAIContext(state, state.aiConsent);

    const result = await runApprovedAIRequest({
      actionType: "daily_coach",
      state,
      approvedContext: { ...context, activeTasks: [] }
    });

    expect(result.output.safetyStatus).toBe("blocked");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends only consent-filtered context, not raw state fields", async () => {
    let sentBody = "";
    vi.stubGlobal("fetch", vi.fn(async (_url, init) => {
      sentBody = String((init as RequestInit).body ?? "");
      return new Response(JSON.stringify(realProviderResponse("r4")), { status: 200 });
    }));
    const state = {
      ...realConsentState(),
      rawLocalStorage: "nexus_local_state secret-token-123456"
    };
    const context = buildConsentFilteredAIContext(state, state.aiConsent);

    await routeAIProvider(
      { actionType: "daily_coach", context, requestId: "r4" },
      state.aiConsent,
      { clientSessionId: "session-r4", subscription: state.subscription }
    );

    expect(sentBody).not.toContain("rawLocalStorage");
    expect(sentBody).not.toContain("nexus_local_state");
    expect(sentBody).not.toContain("secret-token");
  });
});
