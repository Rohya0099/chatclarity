import type { Habit, Task } from "@/lib/types/nexus-types";

export type CompletionStats = {
  completedTasks: number;
  totalTasks: number;
  completedHabits: number;
  totalHabits: number;
  taskCompletionPercent: number;
  habitCompletionPercent: number;
  dayScore: number;
};

export function calculateCompletionStats(
  tasks: Task[],
  habits: Habit[]
): CompletionStats {
  const totalTasks = tasks.length;
  const totalHabits = habits.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const completedHabits = habits.filter((habit) => habit.completedToday).length;
  const taskCompletionPercent =
    totalTasks > 0 ? completedTasks / totalTasks : 0;
  const habitCompletionPercent =
    totalHabits > 0 ? completedHabits / totalHabits : 0;
  const dayScore =
    totalTasks === 0 && totalHabits === 0
      ? 0
      : Math.round(taskCompletionPercent * 60 + habitCompletionPercent * 40);

  return {
    completedTasks,
    totalTasks,
    completedHabits,
    totalHabits,
    taskCompletionPercent,
    habitCompletionPercent,
    dayScore
  };
}
