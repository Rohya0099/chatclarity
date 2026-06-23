import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";

export function runGoalGapAgent(input: AgentInput): AgentOutput {
  const gaps = input.context.activeGoals.filter((goal) => !goal.linkedTaskCount).slice(0, 3);

  return createAgentOutput({
    type: "goal_gap",
    title: gaps.length ? "Goals Need Action Links" : "Goals Have Action Coverage",
    message: gaps.length
      ? "Some active goals do not have active task links in the safe local context."
      : "No obvious goal-action gaps were found from the local summaries.",
    recommendations: gaps.length
      ? gaps.map((goal) => `Add one concrete task for: ${goal.title}`)
      : ["Review goal progress once this week.", "Keep tasks connected to outcomes."],
    confidence: input.context.activeGoals.length ? 0.84 : 0.55,
    sourceAgent: "goal-gap-agent"
  });
}
