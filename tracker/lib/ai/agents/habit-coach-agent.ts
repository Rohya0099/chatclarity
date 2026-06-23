import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";

export function runHabitCoachAgent(input: AgentInput): AgentOutput {
  const incomplete = input.context.activeHabits
    .filter((habit) => habit.status === "incomplete_today")
    .slice(0, 3);

  return createAgentOutput({
    type: "habit",
    title: incomplete.length ? "Habit Nudge" : "Habits Look Settled",
    message: incomplete.length
      ? "A few active habits are still open today. Keep the fix tiny."
      : "The active habit summary does not show an urgent habit gap.",
    recommendations: incomplete.length
      ? incomplete.map((habit) => `Make ${habit.title} a two-minute version today.`)
      : ["Maintain the current routine.", "Do not add a new habit unless the current set feels stable."],
    confidence: input.context.activeHabits.length ? 0.8 : 0.54,
    sourceAgent: "habit-coach-agent"
  });
}
