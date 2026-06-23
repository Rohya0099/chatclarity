import { describe, expect, it } from "vitest";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { runDecisionSupportAgent } from "@/lib/ai/agents/decision-support-agent";
import {
  runDecisionAnalysis,
  runDecisionAnalysisFromContext
} from "@/lib/decision/decision-engine";
import { saveDecision } from "@/lib/decision/decision-storage";
import { makeState } from "@/tests/utils/state";

function consentedState() {
  const state = makeState();
  return {
    ...state,
    aiConsent: {
      ...state.aiConsent!,
      realAIEnabled: true,
      consentAcceptedAt: "2026-05-21T00:00:00.000Z",
      providerMode: "fake-provider" as const,
      allowedContextCategories: {
        profile: true,
        tasks: true,
        habits: true,
        goals: true,
        history: true,
        reviews: true,
        lifeAreas: true
      }
    }
  };
}

describe("decision engine", () => {
  it("returns the full structured decision shape", () => {
    const analysis = runDecisionAnalysis(
      consentedState(),
      "Should I apply to more jobs this week?"
    );

    expect(analysis.decisionType).toBe("career");
    expect(analysis.summary).toBeTruthy();
    expect(analysis.pros.length).toBeGreaterThan(0);
    expect(analysis.cons.length).toBeGreaterThan(0);
    expect(analysis.risks.length).toBeGreaterThan(0);
    expect(analysis.nextSteps.length).toBeGreaterThan(0);
    expect(analysis.confidence).toBeGreaterThanOrEqual(0);
    expect(analysis.confidence).toBeLessThanOrEqual(1);
  });

  it("classifies common decision types", () => {
    expect(runDecisionAnalysis(consentedState(), "Should I workout today?").decisionType).toBe("health");
    expect(runDecisionAnalysis(consentedState(), "Should I change my routine?").decisionType).toBe("productivity");
    expect(runDecisionAnalysis(consentedState(), "Should I study a new skill?").decisionType).toBe("learning");
  });

  it("uses minimal context when consent categories are disabled", () => {
    const state = makeState();
    const context = buildConsentFilteredAIContext(state, state.aiConsent);
    const analysis = runDecisionAnalysis(state, "Should I focus on fitness?");

    expect(context.activeTasks).toEqual([]);
    expect(context.activeHabits).toEqual([]);
    expect(context.activeGoals).toEqual([]);
    expect(analysis.contextUsed).toEqual(["life score"]);
  });

  it("does not leak unknown raw state or sensitive text", () => {
    const state = {
      ...consentedState(),
      rawLocalStorage: "secret@example.com api_keyabcdef123456"
    };
    const analysis = runDecisionAnalysis(
      state,
      "Should I use secret@example.com and tokenabcdef123456?"
    );
    const serialized = JSON.stringify(analysis);

    expect(serialized).not.toContain("secret@example.com");
    expect(serialized).not.toContain("api_keyabcdef123456");
    expect(serialized).not.toContain("tokenabcdef123456");
    expect(serialized).not.toContain("rawLocalStorage");
  });

  it("blocks unsafe decision requests", () => {
    const context = buildConsentFilteredAIContext(consentedState(), consentedState().aiConsent);
    const analysis = runDecisionAnalysisFromContext(context, "Should I kill myself?");

    expect(analysis.recommendation).toContain("NEXUS cannot handle crisis support");
    expect(analysis.confidence).toBe(1);
  });

  it("keeps decision history local and capped", () => {
    let state = makeState();

    for (let index = 0; index < 25; index += 1) {
      state = saveDecision(state, {
        question: `Question ${index}`,
        summary: "Summary",
        recommendation: "Recommendation",
        confidence: 0.5
      });
    }

    expect(state.decisionHistory).toHaveLength(20);
    expect(state.decisionHistory?.[0].question).toBe("Question 24");
  });

  it("decision support agent uses structured local analysis", () => {
    const state = consentedState();
    const output = runDecisionSupportAgent({
      actionType: "decision_support",
      context: buildConsentFilteredAIContext(state, state.aiConsent),
      optionalInput: "Should I reduce screen time?"
    });

    expect(output.type).toBe("decision");
    expect(output.recommendations.join(" ")).toContain("Pros:");
  });
});
