import type { AgentOutput, AIInsightType } from "@/lib/ai/types/ai-types";

export function createAgentOutput({
  type,
  title,
  message,
  recommendations,
  confidence,
  sourceAgent
}: {
  type: AIInsightType;
  title: string;
  message: string;
  recommendations: string[];
  confidence: number;
  sourceAgent: string;
}): AgentOutput {
  return {
    id: `${sourceAgent}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    title,
    message,
    recommendations,
    confidence: Math.max(0, Math.min(1, confidence)),
    safetyStatus: "safe",
    createdAt: new Date().toISOString(),
    sourceAgent
  };
}
