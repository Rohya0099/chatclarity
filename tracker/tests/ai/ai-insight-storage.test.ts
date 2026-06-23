import { describe, expect, it } from "vitest";
import {
  clearAIInsights,
  dismissAIInsight,
  getUnreadAIInsights,
  saveAIInsight,
  saveAIInsights
} from "@/lib/ai/ai-insight-storage";
import { runDailyAISet } from "@/lib/ai/orchestrator";
import { getNexusState, NEXUS_STORAGE_KEY } from "@/lib/storage/local-storage";
import { makeState } from "@/tests/utils/state";
import type { AgentOutput } from "@/lib/ai/types/ai-types";

const blocked: AgentOutput = {
  id: "blocked",
  type: "coach",
  title: "Blocked",
  message: "Blocked",
  recommendations: [],
  confidence: 1,
  safetyStatus: "blocked",
  createdAt: "2026-05-20T00:00:00.000Z",
  sourceAgent: "test-agent"
};

describe("AI insight storage", () => {
  it("saves unread non-blocked insights and supports dismissal", () => {
    const state = saveAIInsights(makeState(), runDailyAISet(makeState()));

    expect(getUnreadAIInsights(state).length).toBeGreaterThan(0);
    const dismissed = dismissAIInsight(state, state.aiInsights[0].id);
    expect(getUnreadAIInsights(dismissed).length).toBe(state.aiInsights.length - 1);
  });

  it("does not save blocked insights", () => {
    expect(saveAIInsight(makeState(), blocked).aiInsights).toHaveLength(0);
  });

  it("clears insights", () => {
    const state = saveAIInsights(makeState(), runDailyAISet(makeState()));
    expect(clearAIInsights(state).aiInsights).toEqual([]);
  });

  it("migration defaults aiInsights and localAIEnabled", () => {
    const legacy = makeState();
    const { aiInsights, localAIEnabled, ...withoutAI } = legacy;
    window.localStorage.setItem(NEXUS_STORAGE_KEY, JSON.stringify(withoutAI));

    const state = getNexusState();
    expect(state?.aiInsights).toEqual([]);
    expect(state?.localAIEnabled).toBe(false);
  });
});
