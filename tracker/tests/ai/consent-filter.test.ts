import { describe, expect, it } from "vitest";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { getNexusState, NEXUS_STORAGE_KEY } from "@/lib/storage/local-storage";
import { makeState } from "@/tests/utils/state";

describe("consent-filtered AI context", () => {
  it("returns minimal context when no categories are selected", () => {
    const state = makeState();
    const context = buildConsentFilteredAIContext(state, state.aiConsent);

    expect(context.persona).toBe("Student");
    expect(context.today.dayScore).toBeTypeOf("number");
    expect(context.today.xp).toBe(0);
    expect(context.activeTasks).toEqual([]);
  });

  it("removes disabled categories and unknown fields", () => {
    const state = {
      ...makeState(),
      rawLocalStorage: "should never pass",
      aiConsent: {
        ...makeState().aiConsent!,
        allowedContextCategories: {
          profile: true,
          tasks: false,
          habits: false,
          goals: true,
          history: false,
          reviews: false,
          lifeAreas: false
        }
      }
    };
    const context = buildConsentFilteredAIContext(state, state.aiConsent);
    const serialized = JSON.stringify(context);

    expect(context.displayName).toBe("Tester");
    expect(context.activeTasks).toEqual([]);
    expect(context.activeGoals.length).toBeGreaterThanOrEqual(0);
    expect(serialized).not.toContain("rawLocalStorage");
    expect(serialized).not.toContain("should never pass");
  });

  it("migration defaults consent false", () => {
    const legacy = makeState();
    const { aiConsent, aiUsage, aiRequestLogs, ...withoutConsent } = legacy;
    window.localStorage.setItem(NEXUS_STORAGE_KEY, JSON.stringify(withoutConsent));

    const state = getNexusState();
    expect(state?.aiConsent?.realAIEnabled).toBe(false);
    expect(state?.aiConsent?.providerMode).toBe("mock");
    expect(state?.aiRequestLogs).toEqual([]);
  });
});
