import { saveAutoInsights } from "@/lib/ai/ai-insight-storage";
import { runAIAgent } from "@/lib/ai/orchestrator";
import { generateDayEndInsight } from "@/lib/ai/insights/day-end-insight";
import { generateMorningBrief } from "@/lib/ai/insights/morning-brief";
import { prioritizeInsights } from "@/lib/ai/insights/insight-priority";
import { generateWeeklyDebrief } from "@/lib/ai/insights/weekly-debrief";
import { getTodayKey } from "@/lib/history/daily-history";
import { getWeekStart } from "@/lib/planning/week-utils";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type AITriggerType =
  | "onDashboardLoad"
  | "onDayStartComplete"
  | "onDayEndComplete"
  | "onReviewSubmit"
  | "onLifeScoreUpdate";

export function shouldRunTrigger(
  state: NexusLocalState,
  triggerType: AITriggerType
): boolean {
  if (!state.localAIEnabled || !state.aiProactive?.enabled) {
    return false;
  }

  const today = getTodayKey();
  const week = getWeekStart();

  if (
    (triggerType === "onDashboardLoad" || triggerType === "onDayStartComplete") &&
    state.aiProactive.morningBrief &&
    state.aiTriggerMeta?.lastMorningBrief !== today
  ) {
    return true;
  }

  if (
    (triggerType === "onDashboardLoad" || triggerType === "onReviewSubmit") &&
    state.aiProactive.dailyCoach &&
    state.aiTriggerMeta?.lastDailyCoach !== today
  ) {
    return true;
  }

  if (
    triggerType === "onDashboardLoad" &&
    state.aiProactive.weeklyDebrief &&
    state.aiTriggerMeta?.lastWeeklyDebrief !== week
  ) {
    return true;
  }

  if (triggerType === "onDayEndComplete" || triggerType === "onLifeScoreUpdate") {
    return state.aiProactive.dailyCoach;
  }

  return false;
}

export function runAITrigger(
  state: NexusLocalState,
  triggerType: AITriggerType
): NexusLocalState {
  if (!shouldRunTrigger(state, triggerType)) {
    return state;
  }

  const today = getTodayKey();
  const week = getWeekStart();
  const insights: AgentOutput[] = [];
  const nextMeta = { ...(state.aiTriggerMeta ?? {}) };

  if (
    (triggerType === "onDashboardLoad" || triggerType === "onDayStartComplete") &&
    state.aiProactive?.morningBrief &&
    nextMeta.lastMorningBrief !== today
  ) {
    insights.push(generateMorningBrief(state));
    nextMeta.lastMorningBrief = today;
  }

  if (
    (triggerType === "onDashboardLoad" || triggerType === "onReviewSubmit") &&
    state.aiProactive?.dailyCoach &&
    nextMeta.lastDailyCoach !== today
  ) {
    insights.push(runAIAgent("daily_coach", state));
    nextMeta.lastDailyCoach = today;
  }

  if (
    triggerType === "onDashboardLoad" &&
    state.aiProactive?.weeklyDebrief &&
    nextMeta.lastWeeklyDebrief !== week
  ) {
    insights.push(generateWeeklyDebrief(state));
    nextMeta.lastWeeklyDebrief = week;
  }

  if (triggerType === "onDayEndComplete") {
    insights.push(generateDayEndInsight(state));
  }

  if (triggerType === "onLifeScoreUpdate") {
    insights.push(runAIAgent("life_score_explanation", state));
  }

  const prioritized = prioritizeInsights(state, insights);
  const nextState = saveAutoInsights(
    {
      ...state,
      aiTriggerMeta: nextMeta
    },
    prioritized
  );

  return {
    ...nextState,
    aiTriggerMeta: nextMeta,
    updatedAt: new Date().toISOString()
  };
}
