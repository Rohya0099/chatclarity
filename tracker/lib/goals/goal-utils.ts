import type {
  Goal,
  GoalCategory,
  GoalTimeframe,
  LifeArea,
  Task
} from "@/lib/types/nexus-types";

export const goalCategories: GoalCategory[] = [
  "personal",
  "career",
  "health",
  "learning",
  "spiritual",
  "family",
  "custom"
];

export const goalTimeframes: GoalTimeframe[] = [
  "daily",
  "weekly",
  "monthly",
  "yearly",
  "life"
];

export const lifeAreas: LifeArea[] = [
  "Career",
  "Health",
  "Learning",
  "Family",
  "Spiritual",
  "Finance",
  "Creativity",
  "Discipline",
  "Custom"
];

export function inferLifeAreaFromCategory(category: GoalCategory): LifeArea {
  const map: Record<GoalCategory, LifeArea> = {
    career: "Career",
    health: "Health",
    learning: "Learning",
    spiritual: "Spiritual",
    family: "Family",
    personal: "Discipline",
    custom: "Custom"
  };

  return map[category];
}

export function clampGoalProgress(progress: number): number {
  if (Number.isNaN(progress)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(progress)));
}

export function calculateGoalAlignmentPercent(tasks: Task[]): number {
  if (tasks.length === 0) {
    return 0;
  }

  const linkedTasks = tasks.filter((task) => Boolean(task.goalId)).length;
  return Math.round((linkedTasks / tasks.length) * 100);
}

export function getGoalTitle(goals: Goal[], goalId?: string): string | null {
  if (!goalId) {
    return null;
  }

  return goals.find((goal) => goal.id === goalId)?.title ?? null;
}

export function getActiveGoals(goals: Goal[]): Goal[] {
  return goals.filter((goal) => !goal.completed);
}

export function getCompletedGoals(goals: Goal[]): Goal[] {
  return goals.filter((goal) => goal.completed);
}
