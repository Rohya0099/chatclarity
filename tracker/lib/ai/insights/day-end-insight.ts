import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function generateDayEndInsight(state: NexusLocalState): AgentOutput {
  const completedTasks = state.tasks.filter((task) => task.completed).length;
  const openTasks = state.tasks.length - completedTasks;
  const completedHabits = state.habits.filter(
    (habit) => habit.active !== false && habit.completedToday
  ).length;
  const activeHabits = state.habits.filter((habit) => habit.active !== false).length;
  const missedAreas = [
    openTasks > 0 ? `${openTasks} task${openTasks === 1 ? "" : "s"}` : "",
    activeHabits - completedHabits > 0
      ? `${activeHabits - completedHabits} habit${activeHabits - completedHabits === 1 ? "" : "s"}`
      : ""
  ].filter(Boolean);

  return createAgentOutput({
    type: "coach",
    title: "Evening Insight",
    message: `You completed ${completedTasks} task${completedTasks === 1 ? "" : "s"} and ${completedHabits}/${activeHabits} active habits. ${missedAreas.length ? `Missed areas: ${missedAreas.join(", ")}.` : "No major missed area from local data."}`,
    recommendations: [
      missedAreas.length ? "Move one missed item into tomorrow's focus." : "Repeat today's strongest pattern tomorrow.",
      "Keep tomorrow's first task small and clear."
    ],
    confidence: state.tasks.length || state.habits.length ? 0.76 : 0.45,
    sourceAgent: "day-end-insight-system"
  });
}
