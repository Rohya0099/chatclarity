import {
  buildConsentFilteredAIContext,
  estimateContextTokens
} from "@/lib/ai/data-boundary";
import {
  createAIRequestLog,
  saveAIRequestLog
} from "@/lib/ai/audit/ai-request-audit";
import {
  canRunAIRequest,
  recordAIUsage,
  resetAIUsageIfNewDay
} from "@/lib/ai/limits/ai-limits";
import { routeAIProvider } from "@/lib/ai/providers/provider-router";
import { runMockLocalProvider } from "@/lib/ai/providers/mock-local-provider";
import {
  safetyCheckOutput,
  simplifyForSimpleMode,
  validateAgentOutput
} from "@/lib/ai/safety/ai-safety";
import type { AIContext, AIActionType, AgentOutput } from "@/lib/ai/types/ai-types";
import type { AIProviderName, AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type ApprovedRunnerInput = {
  actionType: AIActionType;
  state: NexusLocalState;
  userInput?: string;
  approvedContext: AIContext;
};

type ApprovedRunnerResult = {
  state: NexusLocalState;
  output: AgentOutput;
  response?: AIProviderResponse;
};

function createBlockedOutput(message: string, sourceAgent = "approved-ai-runner"): AgentOutput {
  return {
    id: `blocked-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: "coach",
    title: "AI Request Blocked",
    message,
    recommendations: ["Use local mock AI or update consent settings."],
    confidence: 1,
    safetyStatus: "blocked",
    createdAt: new Date().toISOString(),
    sourceAgent
  };
}

function categoriesUsed(context: AIContext): string[] {
  return [
    context.displayName || context.lifeFocus ? "profile" : "",
    context.activeTasks.length ? "tasks" : "",
    context.activeHabits.length ? "habits" : "",
    context.activeGoals.length || context.weeklyFocus ? "goals" : "",
    context.last7Days.length ? "history" : "",
    context.latestReview ? "reviews" : "",
    context.lifeAreaScores.length ? "lifeAreas" : "",
    context.recentChatMessages?.length ? "chat" : ""
  ].filter(Boolean);
}

function stripChatContext(context: AIContext): AIContext {
  const { recentChatMessages, ...baseContext } = context;
  return baseContext;
}

function contextMatchesApproved(state: NexusLocalState, context: AIContext): boolean {
  return JSON.stringify(buildConsentFilteredAIContext(state, state.aiConsent)) === JSON.stringify(stripChatContext(context));
}

function selectedProvider(state: NexusLocalState): AIProviderName {
  if (!state.aiConsent?.realAIEnabled) {
    return "mock-local";
  }

  if (state.aiConsent.providerMode === "real-provider") {
    return "real-provider";
  }

  return state.aiConsent.providerMode === "fake-provider" ? "fake-provider" : "mock-local";
}

export async function runApprovedAIRequest({
  actionType,
  state,
  userInput,
  approvedContext
}: ApprovedRunnerInput): Promise<ApprovedRunnerResult> {
  const requestId = `ai-request-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const provider = selectedProvider(state);
  const usedCategories = categoriesUsed(approvedContext);
  let nextState = resetAIUsageIfNewDay(state);

  if (!state.aiConsent?.realAIEnabled) {
    const log = createAIRequestLog({
      requestId,
      actionType,
      provider,
      contextCategoriesUsed: usedCategories,
      estimatedTokens: estimateContextTokens(approvedContext),
      status: "blocked"
    });
    return {
      state: saveAIRequestLog(nextState, log),
      output: createBlockedOutput("Real AI preparation requires explicit consent.")
    };
  }

  if (!contextMatchesApproved(state, approvedContext)) {
    const log = createAIRequestLog({
      requestId,
      actionType,
      provider,
      contextCategoriesUsed: usedCategories,
      estimatedTokens: estimateContextTokens(approvedContext),
      status: "blocked"
    });
    return {
      state: saveAIRequestLog(nextState, log),
      output: createBlockedOutput("Approved context did not match the consent-filtered boundary.")
    };
  }

  const approvedTokens = estimateContextTokens(approvedContext);
  const limit = canRunAIRequest(nextState, actionType, provider, approvedTokens);
  if (!limit.allowed) {
    const log = createAIRequestLog({
      requestId,
      actionType,
      provider,
      contextCategoriesUsed: usedCategories,
      estimatedTokens: estimateContextTokens(approvedContext),
      status: "rate_limited"
    });
    return {
      state: saveAIRequestLog(nextState, log),
      output: createBlockedOutput(limit.message ?? "AI preview limit reached for today. Local mock AI is still available.")
    };
  }

  try {
    const response = await routeAIProvider(
      { actionType, context: approvedContext, userInput, requestId },
      state.aiConsent,
      {
        subscription: state.subscription,
        clientSessionId: state.profile.createdAt || state.lastActiveDate || "local-session"
      }
    );
    response.output = simplifyForSimpleMode(
      safetyCheckOutput(validateAgentOutput(response.output)),
      approvedContext.mode
    );
    nextState = recordAIUsage(nextState, response, actionType);
    nextState = saveAIRequestLog(
      nextState,
      createAIRequestLog({
        requestId,
        actionType,
        provider: response.provider,
        contextCategoriesUsed: usedCategories,
        estimatedTokens: response.estimatedTokens,
        simulatedCost: response.simulatedCost,
        status: "completed"
      })
    );
    return { state: nextState, output: response.output, response };
  } catch {
    const fallback = await runMockLocalProvider({
      actionType,
      context: approvedContext,
      userInput,
      requestId
    });
    fallback.output = simplifyForSimpleMode(
      safetyCheckOutput(validateAgentOutput(fallback.output)),
      approvedContext.mode
    );
    nextState = saveAIRequestLog(
      nextState,
      createAIRequestLog({
        requestId,
        actionType,
        provider: "mock-local",
        contextCategoriesUsed: usedCategories,
        estimatedTokens: fallback.estimatedTokens,
        simulatedCost: fallback.simulatedCost,
        status: "completed"
      })
    );
    return { state: nextState, output: fallback.output, response: fallback };
  }
}
