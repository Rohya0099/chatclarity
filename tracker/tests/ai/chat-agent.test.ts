import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { runChatAgent } from "@/lib/ai/agents/chat-agent";
import {
  appendAIChatMessage,
  appendAIChatMessages,
  createAIChatMessage,
  getRecentChatContext
} from "@/lib/ai/chat-storage";
import { runApprovedAIRequest } from "@/lib/ai/approved-ai-runner";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { makeState } from "@/tests/utils/state";

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  });
}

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
        habits: true,
        goals: true,
        history: true,
        reviews: true,
        lifeAreas: true
      }
    }
  };
}

describe("AI chat", () => {
  it("chat agent returns structured coaching without raw state", () => {
    const output = runChatAgent(makeState(), "What should I focus on?");
    const serialized = JSON.stringify(output);

    expect(output.type).toBe("chat");
    expect(output.message).toContain("Short answer");
    expect(output.message).toContain("Reasoning");
    expect(output.recommendations.length).toBeGreaterThan(0);
    expect(serialized).not.toContain("nexus_local_state");
  });

  it("chat history stores the last 50 messages only", () => {
    const state = Array.from({ length: 55 }, (_, index) =>
      createAIChatMessage(index % 2 === 0 ? "user" : "assistant", `Message ${index}`)
    ).reduce((nextState, message) => appendAIChatMessage(nextState, message), makeState());

    expect(state.aiChatHistory).toHaveLength(50);
    expect(state.aiChatHistory?.[0].message).toBe("Message 5");
  });

  it("recent chat context uses only the last five messages", () => {
    const state = appendAIChatMessages(
      makeState(),
      Array.from({ length: 8 }, (_, index) => createAIChatMessage("user", `Chat ${index}`))
    );

    expect(getRecentChatContext(state, 5)).toHaveLength(5);
    expect(getRecentChatContext(state, 5)[0].message).toBe("Chat 3");
  });

  it("approved runner requires consent for chat", async () => {
    const state = makeState();
    const context = {
      ...buildConsentFilteredAIContext(state, state.aiConsent),
      recentChatMessages: [{ role: "user" as const, message: "Hello" }]
    };
    const result = await runApprovedAIRequest({
      actionType: "chat",
      state,
      userInput: "Hello",
      approvedContext: context
    });

    expect(result.output.safetyStatus).toBe("blocked");
  });

  it("approved chat uses fake provider when consented", async () => {
    const state = consentedState();
    const context = {
      ...buildConsentFilteredAIContext(state, state.aiConsent),
      recentChatMessages: [{ role: "user" as const, message: "What next?" }]
    };
    const result = await runApprovedAIRequest({
      actionType: "chat",
      state,
      userInput: "What next?",
      approvedContext: context
    });

    expect(result.response?.provider).toBe("fake-provider");
    expect(result.output.type).toBe("chat");
  });

  it("chat source contains no external network primitives", () => {
    const text = [join(process.cwd(), "lib", "ai", "agents"), join(process.cwd(), "lib", "ai", "chat-storage.ts")]
      .flatMap((dir) => statSync(dir).isDirectory() ? sourceFiles(dir) : [dir])
      .filter((file) => /\.(ts|tsx|js|jsx|mjs)$/.test(file))
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");

    expect(text).not.toMatch(/fetch\s*\(/);
    expect(text).not.toMatch(/\baxios\b/);
    expect(text).not.toMatch(/\bgroq\b/i);
  });
});
