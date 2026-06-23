import type { NexusLocalState } from "@/lib/types/nexus-types";

export type SubscriptionPlan = "free" | "pro";

export type SubscriptionLimits = {
  realAICallsPerDay: number;
  decisionCallsPerDay: number;
  futureSimulationMaxDays: 7 | 30 | 90;
  advancedInsights: boolean;
};

const limitsByPlan: Record<SubscriptionPlan, SubscriptionLimits> = {
  free: {
    realAICallsPerDay: 5,
    decisionCallsPerDay: 3,
    futureSimulationMaxDays: 30,
    advancedInsights: false
  },
  pro: {
    realAICallsPerDay: 50,
    decisionCallsPerDay: 25,
    futureSimulationMaxDays: 90,
    advancedInsights: true
  }
};

export function getSubscriptionPlan(state: NexusLocalState): SubscriptionPlan {
  if (state.subscription?.plan !== "pro") {
    return "free";
  }

  if (state.subscription.expiresAt && new Date(state.subscription.expiresAt).getTime() < Date.now()) {
    return "free";
  }

  return "pro";
}

export function isProUser(state: NexusLocalState): boolean {
  return getSubscriptionPlan(state) === "pro";
}

export function getSubscriptionLimits(state: NexusLocalState): SubscriptionLimits {
  return limitsByPlan[getSubscriptionPlan(state)];
}

export function canUseRealAI(state: NexusLocalState): boolean {
  const usage = state.aiUsage;
  return (usage?.realProviderRequestsToday ?? 0) < getSubscriptionLimits(state).realAICallsPerDay;
}

export function canUseAdvancedInsights(state: NexusLocalState): boolean {
  return getSubscriptionLimits(state).advancedInsights;
}

export function getRealAIUsageRemaining(state: NexusLocalState): number {
  const limit = getSubscriptionLimits(state).realAICallsPerDay;
  return Math.max(0, limit - (state.aiUsage?.realProviderRequestsToday ?? 0));
}

export function upgradeToPro(state: NexusLocalState): NexusLocalState {
  return {
    ...state,
    subscription: {
      plan: "pro",
      startedAt: new Date().toISOString()
    },
    updatedAt: new Date().toISOString()
  };
}
