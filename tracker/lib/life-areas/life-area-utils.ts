import { inferLifeAreaFromCategory, lifeAreas } from "@/lib/goals/goal-utils";
import type {
  DailyReview,
  Goal,
  Habit,
  LifeArea,
  Task
} from "@/lib/types/nexus-types";

export type LifeAreaScore = {
  lifeArea: LifeArea;
  score: number;
  activeGoalCount: number;
  completedGoalCount: number;
  linkedExecutionRate: number;
};

export function getLifeAreaFromGoal(goal: Goal): LifeArea {
  return goal.lifeArea ?? inferLifeAreaFromCategory(goal.category);
}

function relatedHabitRate(habits: Habit[], area: LifeArea): number {
  const related = habits.filter((habit) =>
    habit.title.toLowerCase().includes(area.toLowerCase())
  );

  if (related.length === 0) {
    return 0;
  }

  return Math.round(
    (related.filter((habit) => habit.completedToday).length / related.length) * 100
  );
}

export function calculateLifeAreaScores({
  goals,
  tasks,
  habits,
  reviews
}: {
  goals: Goal[];
  tasks: Task[];
  habits: Habit[];
  reviews: DailyReview[];
}): LifeAreaScore[] {
  const reviewConsistency = Math.min(100, reviews.length * 14);

  return lifeAreas.map((lifeArea) => {
    const areaGoals = goals.filter((goal) => getLifeAreaFromGoal(goal) === lifeArea);
    const activeGoalCount = areaGoals.filter((goal) => !goal.completed).length;
    const completedGoalCount = areaGoals.filter((goal) => goal.completed).length;
    const goalProgress =
      areaGoals.length > 0
        ? Math.round(
            areaGoals.reduce((total, goal) => total + goal.progress, 0) /
              areaGoals.length
          )
        : 0;
    const goalIds = new Set(areaGoals.map((goal) => goal.id));
    const linkedTasks = tasks.filter((task) => task.goalId && goalIds.has(task.goalId));
    const linkedExecutionRate =
      linkedTasks.length > 0
        ? Math.round(
            (linkedTasks.filter((task) => task.completed).length / linkedTasks.length) *
              100
          )
        : 0;
    const habitRate = relatedHabitRate(habits, lifeArea);
    const score = Math.round(
      goalProgress * 0.5 +
        linkedExecutionRate * 0.25 +
        habitRate * 0.15 +
        reviewConsistency * 0.1
    );

    return {
      lifeArea,
      score,
      activeGoalCount,
      completedGoalCount,
      linkedExecutionRate
    };
  });
}

export function getWeakestLifeArea(scores: LifeAreaScore[]): LifeAreaScore | null {
  return scores.length
    ? scores.reduce((weakest, score) =>
        score.score < weakest.score ? score : weakest
      )
    : null;
}

export function getStrongestLifeArea(scores: LifeAreaScore[]): LifeAreaScore | null {
  return scores.length
    ? scores.reduce((strongest, score) =>
        score.score > strongest.score ? score : strongest
      )
    : null;
}
