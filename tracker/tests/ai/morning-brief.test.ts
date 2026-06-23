import { describe, expect, it } from "vitest";
import { saveAutoInsights } from "@/lib/ai/ai-insight-storage";
import { generateMorningBrief } from "@/lib/ai/insights/morning-brief";
import { prioritizeInsights } from "@/lib/ai/insights/insight-priority";
import { makeState } from "@/tests/utils/state";

describe("morning brief", () => {
  it("creates a local morning brief and avoids duplicate auto saves", () => {
    const state = makeState();
    const brief = generateMorningBrief(state);
    const prioritized = prioritizeInsights(state, [brief]);
    const first = saveAutoInsights(state, prioritized);
    const second = saveAutoInsights(first, prioritized);

    expect(brief.title).toBe("Morning Brief");
    expect(brief.message).toContain("Your score is");
    expect(first.aiInsights).toHaveLength(1);
    expect(second.aiInsights).toHaveLength(1);
  });
});
