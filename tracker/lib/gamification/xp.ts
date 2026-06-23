import type { Habit, Task, TaskPriority } from "@/lib/types/nexus-types";

export const TASK_XP_BY_PRIORITY: Record<TaskPriority, number> = {
  low: 10,
  medium: 20,
  high: 35
};

export const HABIT_COMPLETION_XP = 20;

export function getTaskXpValue(priority: TaskPriority): number {
  return TASK_XP_BY_PRIORITY[priority];
}

export function calculateTaskXp(tasks: Task[]): number {
  return tasks.reduce((total, task) => {
    return task.completed ? total + task.xpValue : total;
  }, 0);
}

export function calculateHabitXp(habits: Habit[]): number {
  return habits.reduce((total, habit) => {
    return habit.completedToday ? total + HABIT_COMPLETION_XP : total;
  }, 0);
}

export function calculateTotalXp(tasks: Task[], habits: Habit[]): number {
  return calculateTaskXp(tasks) + calculateHabitXp(habits);
}
