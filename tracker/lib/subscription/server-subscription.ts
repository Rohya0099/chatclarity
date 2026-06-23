import type { SubscriptionState } from "@/lib/types/nexus-types";

const serverPlans = new Map<string, SubscriptionState>();

function isActive(plan: SubscriptionState): boolean {
  return !plan.expiresAt || Date.parse(plan.expiresAt) > Date.now();
}

export function getServerPlan(sessionId: string): SubscriptionState {
  const stored = serverPlans.get(sessionId);

  if (stored?.plan === "pro" && isActive(stored)) {
    return stored;
  }

  return { plan: "free" };
}

export function isProUserServer(sessionId: string): boolean {
  return getServerPlan(sessionId).plan === "pro";
}

export function syncServerPlanForSession(sessionId: string, plan: SubscriptionState) {
  serverPlans.set(sessionId, {
    plan: plan.plan === "pro" ? "pro" : "free",
    startedAt: plan.startedAt,
    expiresAt: plan.expiresAt
  });
}

export function resetServerPlansForTests() {
  serverPlans.clear();
}
