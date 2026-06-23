import { runAIAgent } from "@/lib/ai/orchestrator";
import { getPlanSuccessRate, getWeakPlanPatterns } from "@/lib/action-plan/plan-feedback-learning";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import { getLifeScoreTrend } from "@/lib/life-score/life-score-history";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function generateWeeklyDebrief(state: NexusLocalState): AgentOutput {
  const base = runAIAgent("weekly_debrief", state);
  const lifeScore = calculateNexusLifeScore(state);
  const history = state.dailyHistory.slice(-7);
  const average = history.length
    ? Math.round(history.reduce((sum, day) => sum + day.dayScore, 0) / history.length)
    : 0;
  const strongest = lifeScore.strongestArea?.label ?? "Not enough data";
  const weakest = lifeScore.weakestArea?.label ?? "Not enough data";
  const trend = getLifeScoreTrend(state);
  const planSuccessRate = getPlanSuccessRate(state);
  const weakPlanPattern = getWeakPlanPatterns(state)[0];

  return {
    ...base,
    type: "weekly",
    title: "Weekly Debrief",
    message: `Weekly average: ${average}. Strongest area: ${strongest}. Weakest area: ${weakest}. Trend: ${trend}. Plan success trend: ${planSuccessRate}%.`,
    recommendations: [
      `Next week focus: improve ${weakest}.`,
      weakPlanPattern ? `Plan feedback: ${weakPlanPattern}` : "Keep approved plans small enough to finish.",
      ...base.recommendations.slice(0, 2)
    ].slice(0, 4),
    sourceAgent: "weekly-debrief-system"
  };
}
