import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";

export function runMorningBriefAgent(input: AgentInput): AgentOutput {
  const { context } = input;
  const highPriorityTasks = context.activeTasks
    .sort((a, b) => {
      const rank = (priority?: string) => priority === "high" ? 3 : priority === "medium" ? 2 : 1;
      return rank(b.priority) - rank(a.priority);
    })
    .slice(0, 2);
  const goal = context.activeGoals.find((item) => (item.progress ?? 0) < 70);
  const habit = context.activeHabits.find((item) => item.status === "incomplete_today");
  const recommendations = [
    ...highPriorityTasks.map((task) => `Start with: ${task.title}`),
    goal ? `Move one goal forward: ${goal.title}` : "",
    habit ? `Protect the rhythm: ${habit.title}` : ""
  ].filter(Boolean).slice(0, 3);

  return createAgentOutput({
    type: "brief",
    title: context.mode === "advanced" ? "AI Systems Preview: Morning Brief" : "Morning Brief",
    message: recommendations.length
      ? "Here are the strongest local priorities for today."
      : "No active tasks or habits are waiting. Keep the day light and intentional.",
    recommendations: recommendations.length ? recommendations : ["Choose one useful action for the next 20 minutes."],
    confidence: context.activeTasks.length || context.activeHabits.length ? 0.82 : 0.58,
    sourceAgent: "morning-brief-agent"
  });
}
