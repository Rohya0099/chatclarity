import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import { estimateContextTokens } from "@/lib/ai/data-boundary";
import {
  ESTIMATED_REAL_COST_PER_TOKEN,
  MAX_REAL_PROVIDER_TOKENS_PER_REQUEST
} from "@/lib/ai/limits/ai-limits";
import { buildProviderPrompt } from "@/lib/ai/prompts/prompt-builder";
import type { AIInsightType, AgentOutput } from "@/lib/ai/types/ai-types";
import type { AIProviderRequest, AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";

type OpenAIChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    total_tokens?: number;
  };
};

function timeoutSignal(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

function extractJsonLike(text: string): unknown | null {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      return null;
    }

    try {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    } catch {
      return null;
    }
  }
}

function outputType(actionType: AIProviderRequest["actionType"]): AIInsightType {
  if (actionType === "chat") return "chat";
  if (actionType === "decision_support") return "decision";
  if (actionType === "weekly_debrief") return "weekly";
  if (actionType === "morning_brief") return "brief";
  if (actionType === "habit_coach") return "habit";
  if (actionType === "goal_gap") return "goal_gap";
  if (actionType === "life_score_explanation") return "life_score";
  return "coach";
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").slice(0, 5)
    : [];
}

function parseAgentOutput(content: string, request: AIProviderRequest): AgentOutput {
  const parsed = extractJsonLike(content);

  if (parsed && typeof parsed === "object") {
    const data = parsed as Record<string, unknown>;
    const title = typeof data.title === "string" ? data.title : "NEXUS Real AI";
    const message =
      typeof data.message === "string"
        ? data.message
        : typeof data.summary === "string"
          ? data.summary
          : content.slice(0, 1200);
    const recommendations = asStringArray(data.recommendations).length
      ? asStringArray(data.recommendations)
      : asStringArray(data.nextSteps);
    const confidence = typeof data.confidence === "number"
      ? Math.max(0, Math.min(1, data.confidence))
      : 0.7;

    return createAgentOutput({
      type: outputType(request.actionType),
      title,
      message,
      recommendations: recommendations.length ? recommendations : ["Review the response and choose one safe next step."],
      confidence,
      sourceAgent: "real-provider"
    });
  }

  return createAgentOutput({
    type: outputType(request.actionType),
    title: request.actionType === "chat" ? "NEXUS Coach" : "Real AI Response",
    message: content.slice(0, 1200) || "The provider returned an empty response.",
    recommendations: ["Review the guidance before acting.", "Keep changes small and reversible."],
    confidence: content ? 0.68 : 0.35,
    sourceAgent: "real-provider"
  });
}

export async function runOpenAIChatCompletion(
  request: AIProviderRequest
): Promise<AIProviderResponse> {
  const estimatedPromptTokens = estimateContextTokens(request.context);
  if (estimatedPromptTokens > MAX_REAL_PROVIDER_TOKENS_PER_REQUEST) {
    throw new Error("Real provider token limit exceeded.");
  }

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new Error("AI_API_KEY is not configured.");
  }

  const prompt = buildProviderPrompt({
    actionType: request.actionType,
    context: request.context,
    userInput: request.userInput
  });
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL || "gpt-5.2",
      messages: [
        {
          role: "developer",
          content: [prompt.systemPrompt, ...prompt.safetyInstructions].join("\n")
        },
        {
          role: "user",
          content: prompt.userPrompt
        }
      ],
      max_completion_tokens: 700,
      store: false
    }),
    signal: timeoutSignal(12000)
  });

  if (!response.ok) {
    throw new Error("Real provider request failed.");
  }

  const data = (await response.json()) as OpenAIChatCompletionResponse;
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("Real provider returned no content.");
  }

  const usedTokens = data.usage?.total_tokens ?? estimatedPromptTokens;

  return {
    requestId: request.requestId,
    output: parseAgentOutput(content, request),
    provider: "real-provider",
    estimatedTokens: usedTokens,
    simulatedCost: Number((usedTokens * ESTIMATED_REAL_COST_PER_TOKEN).toFixed(6)),
    createdAt: new Date().toISOString()
  };
}
