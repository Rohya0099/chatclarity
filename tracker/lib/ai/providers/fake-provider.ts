import { estimateContextTokens } from "@/lib/ai/data-boundary";
import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AIProviderRequest, AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function runFakeProvider(
  request: AIProviderRequest
): Promise<AIProviderResponse> {
  if (request.userInput === "__fail_fake_provider__") {
    throw new Error("Simulated fake provider failure.");
  }

  await delay(120);
  const estimatedTokens = estimateContextTokens(request.context);
  const isChat = request.actionType === "chat";
  const output = createAgentOutput({
    type: isChat ? "chat" : request.actionType === "decision_support" ? "decision" : "coach",
    title: isChat ? "NEXUS Coach" : "Fake Provider Test Response",
    message: isChat
      ? `Short answer: ${request.userInput ? "take one grounded step now." : "start with a clear question."}\n\nReasoning: I can see only your approved local summary, including score ${request.context.today.dayScore}, ${request.context.activeTasks.length} active task summaries, ${request.context.activeGoals.length} goal summaries, and ${request.context.recentChatMessages?.length ?? 0} recent chat messages. This is a fake-provider simulation; nothing was sent externally.`
      : "This deterministic response simulates a provider result without sending data anywhere.",
    recommendations: isChat
      ? [
          "Choose one task or habit that fits the next 20 minutes.",
          "Write the next physical action in plain words.",
          "Come back after doing it and ask for the next adjustment."
        ]
      : [
          "Review the outbound preview before any future real provider call.",
          "Keep consent categories narrow.",
          "Use local mock AI when provider consent is not needed."
        ],
    confidence: isChat ? 0.7 : 0.66,
    sourceAgent: "fake-provider"
  });

  return {
    requestId: request.requestId,
    output,
    provider: "fake-provider",
    estimatedTokens,
    simulatedCost: Number((estimatedTokens * 0.000002).toFixed(6)),
    createdAt: new Date().toISOString()
  };
}
