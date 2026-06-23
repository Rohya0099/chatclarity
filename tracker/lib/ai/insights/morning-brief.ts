import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import {
  getActiveActionPlans,
  getPlanExecutionSummary
} from "@/lib/action-plan/action-plan-tracking";
import { calculateBurnoutRisk } from "@/lib/burnout/burnout-engine";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import { sortTasksByPriority } from "@/lib/priority/priority-engine";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function generateMorningBrief(state: NexusLocalState): AgentOutput {
  const lifeScore = calculateNexusLifeScore(state);
  const previous = state.lifeScoreHistory?.at(-2)?.score;
  const delta = typeof previous === "number" ? lifeScore.score - previous : 0;
  const highPriorityTasks = sortTasksByPriority(
    state.tasks.filter((task) => !task.completed),
    state
  ).slice(0, 3);
  const missedHabits = state.habits.filter(
    (habit) => habit.active !== false && !habit.completedToday
  );
  const warning = missedHabits.length
    ? `Warning: ${missedHabits.length} active habit${missedHabits.length === 1 ? "" : "s"} still need attention.`
    : "No major habit warning yet.";
  const activePlan = getActiveActionPlans(state)[0];
  const planSummary = activePlan ? getPlanExecutionSummary(activePlan, state) : null;
  const planMessage = planSummary
    ? ` Plan progress: ${planSummary.successScore}% (${planSummary.statusSuggestion}).`
    : "";
  const burnoutRisk = calculateBurnoutRisk(state);
  const burnoutMessage = burnoutRisk.level === "high" || burnoutRisk.level === "critical"
    ? ` Capacity warning: ${burnoutRisk.message}`
    : "";
  const burnoutRecommendation = burnoutRisk.level === "high" || burnoutRisk.level === "critical"
    ? ["Reduce tasks to top 3 before adding anything new."]
    : [];

  return createAgentOutput({
    type: "brief",
    title: "Morning Brief",
    message: `Your score is ${lifeScore.score}${previous ? ` (${delta >= 0 ? "+" : ""}${delta})` : ""}. Focus: complete ${Math.min(2, highPriorityTasks.length || 1)} priority action${highPriorityTasks.length === 1 ? "" : "s"}. ${warning}${planMessage}${burnoutMessage}`,
    recommendations: highPriorityTasks.length
      ? [
          ...burnoutRecommendation,
          ...(planSummary && planSummary.successScore < 40 ? ["Protect the active action plan with one small win."] : []),
          ...highPriorityTasks.map((task) => `Priority: ${task.title}`)
        ].slice(0, 3)
      : [...burnoutRecommendation, "Create or complete one meaningful task.", "Protect one active habit.", "Review your mission before adding work."].slice(0, 3),
    confidence: state.tasks.length || state.habits.length ? 0.82 : 0.5,
    sourceAgent: "morning-brief-system"
  });
}
