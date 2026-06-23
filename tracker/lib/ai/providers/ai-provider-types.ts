import type { AIActionType, AIContext, AgentOutput } from "@/lib/ai/types/ai-types";

export type AIProviderName = "mock-local" | "fake-provider" | "real-provider";

export type AIProviderRequest = {
  actionType: AIActionType;
  context: AIContext;
  userInput?: string;
  requestId: string;
};

export type AIProviderResponse = {
  requestId: string;
  output: AgentOutput;
  provider: AIProviderName;
  estimatedTokens: number;
  simulatedCost: number;
  createdAt: string;
  fallbackUsed?: boolean;
};
