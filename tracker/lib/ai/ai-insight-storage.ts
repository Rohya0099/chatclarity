import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { LocalAIInsight, NexusLocalState } from "@/lib/types/nexus-types";

export function toLocalAIInsight(insight: AgentOutput): LocalAIInsight {
  return {
    ...insight,
    read: false,
    dismissed: false
  };
}

export function saveAIInsight(
  state: NexusLocalState,
  insight: AgentOutput
): NexusLocalState {
  if (insight.safetyStatus === "blocked") {
    return state;
  }

  return {
    ...state,
    aiInsights: [toLocalAIInsight(insight), ...state.aiInsights].slice(0, 24),
    updatedAt: new Date().toISOString()
  };
}

export function saveAIInsights(
  state: NexusLocalState,
  insights: AgentOutput[]
): NexusLocalState {
  return insights.reduce((nextState, insight) => saveAIInsight(nextState, insight), state);
}

function insightDay(insight: Pick<AgentOutput, "createdAt">): string {
  return insight.createdAt.slice(0, 10);
}

export function saveAutoInsights(
  state: NexusLocalState,
  insights: AgentOutput[]
): NexusLocalState {
  const existing = new Set(
    state.aiInsights.map((insight) => `${insight.type}-${insightDay(insight)}`)
  );
  const nextInsights = insights
    .filter((insight) => insight.safetyStatus !== "blocked")
    .filter((insight) => {
      const key = `${insight.type}-${insightDay(insight)}`;
      if (existing.has(key)) {
        return false;
      }
      existing.add(key);
      return true;
    })
    .map((insight) => toLocalAIInsight(insight));

  if (!nextInsights.length) {
    return state;
  }

  return {
    ...state,
    aiInsights: [...nextInsights, ...state.aiInsights].slice(0, 24),
    updatedAt: new Date().toISOString()
  };
}

export function markAIInsightRead(
  state: NexusLocalState,
  insightId: string
): NexusLocalState {
  return {
    ...state,
    aiInsights: state.aiInsights.map((insight) =>
      insight.id === insightId ? { ...insight, read: true } : insight
    ),
    updatedAt: new Date().toISOString()
  };
}

export function dismissAIInsight(
  state: NexusLocalState,
  insightId: string
): NexusLocalState {
  return {
    ...state,
    aiInsights: state.aiInsights.map((insight) =>
      insight.id === insightId ? { ...insight, dismissed: true, read: true } : insight
    ),
    updatedAt: new Date().toISOString()
  };
}

export function getUnreadAIInsights(state: NexusLocalState): LocalAIInsight[] {
  return state.aiInsights.filter((insight) => !insight.read && !insight.dismissed);
}

export function clearAIInsights(state: NexusLocalState): NexusLocalState {
  return {
    ...state,
    aiInsights: [],
    updatedAt: new Date().toISOString()
  };
}
