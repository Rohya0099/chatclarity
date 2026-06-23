import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import type { Goal, Habit, LocalAIInsight, NexusLocalState, Task } from "@/lib/types/nexus-types";

export type PriorityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function getPriorityLevel(score: number): PriorityLevel {
  if (score >= 80) return "CRITICAL";
  if (score >= 60) return "HIGH";
  if (score >= 40) return "MEDIUM";
  return "LOW";
}

function userPriorityScore(priority?: string): number {
  if (priority === "high") return 28;
  if (priority === "medium") return 16;
  if (priority === "low") return 6;
  return 10;
}

function daysSince(value: string | null | undefined): number | null {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return null;
  return Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
}

function linkedGoalImpact(goalId: string | undefined, state: NexusLocalState): number {
  if (!goalId) return 0;
  const goal = state.goals.find((item) => item.id === goalId && !item.completed);
  if (!goal) return 0;
  return goal.progress < 40 ? 18 : goal.progress < 80 ? 12 : 8;
}

function lifeScoreImpact(state: NexusLocalState): number {
  const score = calculateNexusLifeScore(state).score;
  if (score < 300) return 18;
  if (score < 600) return 12;
  if (score < 800) return 8;
  return 4;
}

export function calculateTaskPriority(task: Task, state: NexusLocalState): number {
  if (task.completed) return 0;

  const recurrenceBoost = task.recurrence && task.recurrence !== "none" ? 6 : 0;
  const age = daysSince(task.createdAt);
  const neglect = age === null ? 0 : Math.min(16, age * 3);

  return clampScore(
    userPriorityScore(task.priority) +
      linkedGoalImpact(task.goalId, state) +
      lifeScoreImpact(state) +
      recurrenceBoost +
      neglect
  );
}

export function calculateGoalPriority(goal: Goal, state: NexusLocalState): number {
  if (goal.completed) return 0;

  const linkedTasks = state.tasks.filter((task) => task.goalId === goal.id);
  const incompleteLinkedTasks = linkedTasks.filter((task) => !task.completed);
  const taskGap = linkedTasks.length === 0 ? 26 : incompleteLinkedTasks.length ? 12 : 8;
  const progressNeed = goal.progress < 25 ? 22 : goal.progress < 60 ? 14 : 8;
  const age = daysSince(goal.updatedAt);
  const neglect = age === null ? 0 : Math.min(22, age * 4);
  const lifeAreaGap = state.goals.filter((item) => item.lifeArea === goal.lifeArea).length <= 1 ? 8 : 0;

  return clampScore(progressNeed + taskGap + neglect + lifeAreaGap + lifeScoreImpact(state));
}

export function calculateHabitPriority(habit: Habit, state: NexusLocalState): number {
  if (habit.active === false) return 0;

  const incomplete = habit.completedToday ? 0 : 28;
  const lastDone = daysSince(habit.lastCompletedAt);
  const streakRisk = habit.streak > 0 && !habit.completedToday ? 24 : 0;
  const neglect = lastDone === null ? 18 : lastDone >= 2 ? Math.min(28, lastDone * 8) : 0;

  return clampScore(incomplete + streakRisk + neglect + lifeScoreImpact(state));
}

export function calculateInsightPriority(
  insight: LocalAIInsight,
  state: NexusLocalState
): number {
  const base =
    insight.priority === "high" ? 28 : insight.priority === "medium" ? 18 : 10;
  const existing = typeof insight.priorityScore === "number" ? insight.priorityScore * 0.45 : 0;
  const urgency =
    insight.type === "brief" || insight.type === "coach" || insight.type === "habit"
      ? 18
      : 10;
  const unread = !insight.read && !insight.dismissed ? 12 : 0;

  return clampScore(base + existing + urgency + unread + lifeScoreImpact(state));
}

export function sortTasksByPriority(tasks: Task[], state: NexusLocalState): Task[] {
  return [...tasks].sort(
    (a, b) => calculateTaskPriority(b, state) - calculateTaskPriority(a, state)
  );
}

export function getTopPriorityGoal(state: NexusLocalState): Goal | null {
  return [...state.goals]
    .filter((goal) => !goal.completed)
    .sort((a, b) => calculateGoalPriority(b, state) - calculateGoalPriority(a, state))[0] ?? null;
}

export function getMostNeglectedGoal(state: NexusLocalState): Goal | null {
  return [...state.goals]
    .filter((goal) => !goal.completed)
    .sort((a, b) => (daysSince(b.updatedAt) ?? 0) - (daysSince(a.updatedAt) ?? 0))[0] ?? null;
}

export function getCriticalHabit(state: NexusLocalState): Habit | null {
  return [...state.habits]
    .filter((habit) => habit.active !== false)
    .sort((a, b) => calculateHabitPriority(b, state) - calculateHabitPriority(a, state))[0] ?? null;
}
