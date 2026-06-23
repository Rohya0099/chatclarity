import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type PrioritizedInsight = AgentOutput & {
  priority: "high" | "medium" | "low";
  priorityScore: number;
  whyThisMatters: string;
};

export function calculateInsightPriority(
  state: NexusLocalState,
  insight: AgentOutput
): PrioritizedInsight {
  const lifeScore = calculateNexusLifeScore(state);
  const missingHabits = state.habits.filter(
    (habit) => habit.active !== false && !habit.completedToday
  ).length;
  const highTasks = state.tasks.filter(
    (task) => !task.completed && task.priority === "high"
  ).length;
  const streakRisk = state.stats.streak === 0 ? 15 : 0;
  const scoreImpact = lifeScore.score < 400 ? 25 : lifeScore.score < 650 ? 14 : 6;
  const urgency = insight.type === "brief" || insight.type === "coach" ? 18 : 10;
  const priorityScore = Math.min(
    100,
    scoreImpact + urgency + missingHabits * 8 + highTasks * 10 + streakRisk
  );

  return {
    ...insight,
    priorityScore,
    priority: priorityScore >= 65 ? "high" : priorityScore >= 35 ? "medium" : "low",
    whyThisMatters:
      lifeScore.score < 400
        ? "Your Life Score has room to move quickly if this is handled early."
        : missingHabits > 0
          ? "Habit gaps can pull down consistency if they linger."
          : "This keeps your local growth system aligned."
  };
}

export function prioritizeInsights(
  state: NexusLocalState,
  insights: AgentOutput[]
): PrioritizedInsight[] {
  return insights
    .map((insight) => calculateInsightPriority(state, insight))
    .sort((a, b) => b.priorityScore - a.priorityScore);
}
