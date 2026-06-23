import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";

export function runWeeklyDebriefAgent(input: AgentInput): AgentOutput {
  const days = input.context.last7Days;
  const average = days.length
    ? Math.round(days.reduce((sum, day) => sum + day.dayScore, 0) / days.length)
    : 0;
  const completedTasks = days.reduce((sum, day) => sum + day.tasksCompleted, 0);
  const completedHabits = days.reduce((sum, day) => sum + day.habitsCompleted, 0);

  return createAgentOutput({
    type: "weekly",
    title: "Weekly Local Debrief",
    message: days.length
      ? `Last 7 local records average ${average} with ${completedTasks} tasks and ${completedHabits} habits completed.`
      : "No weekly history is available yet, so the debrief is intentionally light.",
    recommendations: days.length
      ? ["Repeat the strongest day pattern.", "Choose one bottleneck to simplify next week."]
      : ["Build a few daily records first.", "Use day-end review to improve future debriefs."],
    confidence: days.length >= 3 ? 0.76 : 0.45,
    sourceAgent: "weekly-debrief-agent"
  });
}
