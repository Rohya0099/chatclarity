import { estimateContextTokens } from "@/lib/ai/data-boundary";
import { runLocalAgent } from "@/lib/ai/orchestrator";
import type { AIProviderRequest, AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";

export async function runMockLocalProvider(
  request: AIProviderRequest
): Promise<AIProviderResponse> {
  const estimatedTokens = estimateContextTokens(request.context);

  return {
    requestId: request.requestId,
    output: runLocalAgent({
      actionType: request.actionType,
      context: request.context,
      optionalInput: request.userInput
    }),
    provider: "mock-local",
    estimatedTokens,
    simulatedCost: 0,
    createdAt: new Date().toISOString()
  };
}
