import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";

export function runLifeScoreAgent(input: AgentInput): AgentOutput {
  const strongest = [...input.context.lifeAreaScores].sort((a, b) => b.score - a.score)[0];
  const weakest = [...input.context.lifeAreaScores].sort((a, b) => a.score - b.score)[0];
  const message = strongest && weakest
    ? `Local metrics show ${strongest.lifeArea} as strongest and ${weakest.lifeArea} as the area needing the most attention.`
    : "There is not enough local life-area data yet to explain a detailed score.";

  return createAgentOutput({
    type: "life_score",
    title: "Life Score Explanation",
    message,
    recommendations: weakest
      ? [`Add one small action for ${weakest.lifeArea}.`, "Use goals and tasks together for clearer scoring."]
      : ["Add goals, tasks, and reviews to improve local scoring."],
    confidence: input.context.lifeAreaScores.length ? 0.74 : 0.44,
    sourceAgent: "life-score-agent"
  });
}
