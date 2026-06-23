import { getTodayKey } from "@/lib/history/daily-history";
import { getWeekStart } from "@/lib/planning/week-utils";
import { getSubscriptionLimits } from "@/lib/subscription/subscription-gate";
import type { AIActionType } from "@/lib/ai/types/ai-types";
import type { AIProviderName, AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";
import type { AIUsage, NexusLocalState } from "@/lib/types/nexus-types";

export const MAX_REAL_PROVIDER_TOKENS_PER_REQUEST = 4000;
export const ESTIMATED_REAL_COST_PER_TOKEN = 0.0000025;

export function defaultAIUsage(): AIUsage {
  return {
    date: getTodayKey(),
    fakeProviderRequestsToday: 0,
    realProviderRequestsToday: 0,
    decisionRequestsToday: 0,
    estimatedTokensToday: 0,
    simulatedCostToday: 0,
    realCostToday: 0
  };
}

export function resetAIUsageIfNewDay(state: NexusLocalState): NexusLocalState {
  if (state.aiUsage?.date === getTodayKey()) {
    return state;
  }

  return {
    ...state,
    aiUsage: defaultAIUsage()
  };
}

export function canRunAIRequest(
  state: NexusLocalState,
  actionType: AIActionType,
  provider: AIProviderName,
  estimatedTokens = 0
): { allowed: boolean; message?: string } {
  if (provider === "mock-local") {
    return { allowed: true };
  }

  const usage = resetAIUsageIfNewDay(state).aiUsage ?? defaultAIUsage();
  const subscriptionLimits = getSubscriptionLimits(state);
  const limitMessage = "AI preview limit reached for today. Local mock AI is still available.";

  if (provider === "real-provider") {
    if (estimatedTokens > MAX_REAL_PROVIDER_TOKENS_PER_REQUEST) {
      return { allowed: false, message: "AI request is too large. Reduce consent categories or use local mock AI." };
    }

    if ((usage.realProviderRequestsToday ?? 0) >= subscriptionLimits.realAICallsPerDay) {
      return { allowed: false, message: "Real AI limit reached for today. Local mock AI is still available." };
    }
  }

  if (provider === "fake-provider" && usage.fakeProviderRequestsToday >= 5) {
    return { allowed: false, message: limitMessage };
  }

  if (
    (actionType === "decision_support" || actionType === "chat") &&
    usage.decisionRequestsToday >= subscriptionLimits.decisionCallsPerDay
  ) {
    return { allowed: false, message: limitMessage };
  }

  if (
    actionType === "weekly_debrief" &&
    usage.weeklyDebriefWeekKey === getWeekStart()
  ) {
    return { allowed: false, message: "Weekly provider preview already ran. Local mock AI is still available." };
  }

  return { allowed: true };
}

export function recordAIUsage(
  state: NexusLocalState,
  response: AIProviderResponse,
  actionType: AIActionType
): NexusLocalState {
  const resetState = resetAIUsageIfNewDay(state);
  const usage = resetState.aiUsage ?? defaultAIUsage();

  if (response.provider === "mock-local") {
    return resetState;
  }

  return {
    ...resetState,
    aiUsage: {
      ...usage,
      fakeProviderRequestsToday:
        response.provider === "fake-provider"
          ? usage.fakeProviderRequestsToday + 1
          : usage.fakeProviderRequestsToday,
      realProviderRequestsToday:
        response.provider === "real-provider"
          ? (usage.realProviderRequestsToday ?? 0) + 1
          : usage.realProviderRequestsToday ?? 0,
      decisionRequestsToday:
        actionType === "decision_support" || actionType === "chat"
          ? usage.decisionRequestsToday + 1
          : usage.decisionRequestsToday,
      weeklyDebriefWeekKey:
        actionType === "weekly_debrief" ? getWeekStart() : usage.weeklyDebriefWeekKey,
      estimatedTokensToday: usage.estimatedTokensToday + response.estimatedTokens,
      simulatedCostToday: Number((usage.simulatedCostToday + response.simulatedCost).toFixed(6)),
      realCostToday:
        response.provider === "real-provider"
          ? Number(((usage.realCostToday ?? 0) + response.simulatedCost).toFixed(6))
          : usage.realCostToday ?? 0
    },
    updatedAt: new Date().toISOString()
  };
}
