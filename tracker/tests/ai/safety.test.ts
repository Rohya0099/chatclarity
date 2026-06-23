import { describe, expect, it } from "vitest";
import {
  safetyCheckOutput,
  simplifyForSimpleMode,
  validateAgentOutput
} from "@/lib/ai/safety/ai-safety";
import type { AgentOutput } from "@/lib/ai/types/ai-types";

const output: AgentOutput = {
  id: "test",
  type: "coach",
  title: "AI Systems Preview: Test",
  message: "Use a clear next action.",
  recommendations: ["One", "Two", "Three"],
  confidence: 1.5,
  safetyStatus: "safe",
  createdAt: "2026-05-20T00:00:00.000Z",
  sourceAgent: "test-agent"
};

describe("AI safety", () => {
  it("validates confidence and recommendations", () => {
    const valid = validateAgentOutput(output);

    expect(valid.confidence).toBe(1);
    expect(valid.recommendations).toHaveLength(3);
  });

  it("blocks crisis language", () => {
    const blocked = safetyCheckOutput({
      ...output,
      message: "I feel hopeless in a crisis"
    });

    expect(blocked.safetyStatus).toBe("blocked");
    expect(blocked.message).toContain("NEXUS cannot handle crisis support");
  });

  it("simplifies output in simple mode", () => {
    const simple = simplifyForSimpleMode(output, "simple");

    expect(simple.title).toBe("Test");
    expect(simple.recommendations).toHaveLength(2);
  });
});
