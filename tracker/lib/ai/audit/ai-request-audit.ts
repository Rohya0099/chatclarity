import type { AIActionType } from "@/lib/ai/types/ai-types";
import type { AIProviderName } from "@/lib/ai/providers/ai-provider-types";
import type { AIRequestLog, NexusLocalState } from "@/lib/types/nexus-types";

export function createAIRequestLog({
  requestId,
  actionType,
  provider,
  contextCategoriesUsed,
  estimatedTokens = 0,
  simulatedCost = 0,
  status
}: {
  requestId: string;
  actionType: AIActionType;
  provider: AIProviderName;
  contextCategoriesUsed: string[];
  estimatedTokens?: number;
  simulatedCost?: number;
  status: AIRequestLog["status"];
}): AIRequestLog {
  return {
    id: `ai-log-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    requestId,
    actionType,
    provider,
    contextCategoriesUsed,
    estimatedTokens,
    simulatedCost,
    status,
    createdAt: new Date().toISOString()
  };
}

export function saveAIRequestLog(
  state: NexusLocalState,
  log: AIRequestLog
): NexusLocalState {
  return {
    ...state,
    aiRequestLogs: [log, ...(state.aiRequestLogs ?? [])].slice(0, 50),
    updatedAt: new Date().toISOString()
  };
}

export function getRecentAIRequestLogs(state: NexusLocalState): AIRequestLog[] {
  return [...(state.aiRequestLogs ?? [])].slice(0, 10);
}

export function clearAIRequestLogs(state: NexusLocalState): NexusLocalState {
  return {
    ...state,
    aiRequestLogs: [],
    updatedAt: new Date().toISOString()
  };
}
