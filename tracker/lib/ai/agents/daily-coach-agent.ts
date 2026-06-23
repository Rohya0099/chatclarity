import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";

export function runDailyCoachAgent(input: AgentInput): AgentOutput {
  const score = input.context.today.dayScore;
  const burnout = input.context.burnoutRisk;
  const burnoutHigh = burnout?.level === "high" || burnout?.level === "critical";
  const title = score >= 75 ? "Strong Momentum" : score >= 40 ? "Steady The Day" : "Reset Gently";
  const message = score >= 75
    ? "Your local score suggests good execution today. Protect the rhythm."
    : score >= 40
      ? "You have traction, but the day still benefits from a narrow next step."
      : "The dashboard shows a low-score day. Keep the next action small and concrete.";
  const recommendations = score >= 75
    ? [
        input.context.activeTasks[0]
          ? `Finish priority task: ${input.context.activeTasks[0].title}`
          : "Finish one important loose end.",
        "Avoid adding extra work just because momentum feels good."
      ]
    : score >= 40
      ? [
          input.context.activeTasks[0]
            ? `Give 20 minutes to: ${input.context.activeTasks[0].title}`
            : "Pick one active task and give it 20 minutes.",
          "Complete one habit before adding more tasks."
        ]
      : ["Choose the easiest useful task.", "Mark one habit complete if it is honestly done.", "Leave a short review later."];
  const plan = input.context.activePlanProgress?.[0];
  const planLine = plan
    ? ` Active plan progress: ${plan.successScore}% (${plan.statusSuggestion}).`
    : "";
  const planRecommendation = plan && plan.successScore < 40
    ? "Make the active action plan smaller before adding new work."
    : plan
      ? "Use the active action plan as your guardrail for today."
      : "";
  const burnoutLine = burnoutHigh
    ? ` Burnout risk is ${burnout.level}; today should be smaller, not harder.`
    : "";
  const burnoutRecommendations = burnoutHigh
    ? ["Reduce tasks to top 3.", "Protect one small habit.", "Avoid adding new commitments today."]
    : [];

  return createAgentOutput({
    type: "coach",
    title: burnoutHigh ? "Protect Capacity" : title,
    message: `${message}${planLine}${burnoutLine}`,
    recommendations: [
      ...burnoutRecommendations,
      ...(planRecommendation ? [planRecommendation] : []),
      ...recommendations
    ].slice(0, 4),
    confidence: 0.78,
    sourceAgent: "daily-coach-agent"
  });
}
