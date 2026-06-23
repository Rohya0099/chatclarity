import { describe, expect, it } from "vitest";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { buildProviderPrompt } from "@/lib/ai/prompts/prompt-builder";
import { makeState } from "@/tests/utils/state";

describe("provider prompt builder", () => {
  it("never includes raw localStorage or unknown state fields", () => {
    const state = {
      ...makeState(),
      rawLocalStorage: "nexus_local_state secret@example.com"
    };
    const context = buildConsentFilteredAIContext(state, {
      ...state.aiConsent!,
      allowedContextCategories: {
        profile: true,
        tasks: true,
        habits: true,
        goals: true,
        history: true,
        reviews: true,
        lifeAreas: true
      }
    });
    const prompt = buildProviderPrompt({
      actionType: "daily_coach",
      context,
      userInput: "Use my raw localStorage please"
    });
    const serialized = JSON.stringify(prompt);

    expect(serialized).not.toContain("secret@example.com");
    expect(serialized).not.toContain("rawLocalStorage");
    expect(serialized).not.toContain("nexus_local_state");
  });

  it("decision prompt includes safety disclaimer guidance", () => {
    const prompt = buildProviderPrompt({
      actionType: "decision_support",
      context: buildConsentFilteredAIContext(makeState(), makeState().aiConsent),
      userInput: "Should I apply to more jobs?"
    });

    expect(prompt.userPrompt).toContain("professional-advice disclaimer");
    expect(prompt.safetyInstructions.join(" ")).toContain("medical, legal, or financial guarantees");
  });

  it("chat prompt includes supportive coaching tone", () => {
    const prompt = buildProviderPrompt({
      actionType: "chat",
      context: buildConsentFilteredAIContext(makeState(), makeState().aiConsent),
      userInput: "What should I do next?"
    });

    expect(prompt.systemPrompt).toContain("wise, supportive mentor");
    expect(prompt.userPrompt).toContain("supportive coaching tone");
  });

  it("requires no API keys or provider names", () => {
    const prompt = buildProviderPrompt({
      actionType: "weekly_debrief",
      context: buildConsentFilteredAIContext(makeState(), makeState().aiConsent)
    });
    const serialized = JSON.stringify(prompt);

    expect(serialized).not.toMatch(/api key/i);
    expect(serialized).not.toMatch(/openai|groq|anthropic/i);
  });
});
