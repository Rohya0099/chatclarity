import { getCurrentWeekArchive } from "@/lib/analytics/weekly-archive";
import { calculateCompletionStats } from "@/lib/gamification/score";
import { calculateGoalAlignmentPercent } from "@/lib/goals/goal-utils";
import { calculateLifeAreaScores } from "@/lib/life-areas/life-area-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function calculateDashboardMetrics(state: NexusLocalState) {
  const completion = calculateCompletionStats(state.tasks, state.habits);
  const week = getCurrentWeekArchive(state);
  const activeHabits = state.habits.filter((habit) => habit.active !== false);
  const activeGoals = state.goals.filter((goal) => !goal.completed);
  const averageGoalProgress = state.goals.length
    ? Math.round(state.goals.reduce((sum, goal) => sum + goal.progress, 0) / state.goals.length)
    : 0;
  const xpLevel = Math.max(1, Math.floor(state.stats.xp / 250) + 1);
  const xpIntoLevel = state.stats.xp % 250;
  const lifeAreaScores = calculateLifeAreaScores({
    goals: state.goals,
    tasks: state.tasks,
    habits: state.habits,
    reviews: state.dailyReviews
  });

  return {
    completion,
    week,
    activeHabits,
    activeGoals,
    averageGoalProgress,
    goalAlignmentPercent: calculateGoalAlignmentPercent(state.tasks),
    xpLevel,
    xpIntoLevel,
    xpLevelPercent: Math.round((xpIntoLevel / 250) * 100),
    lifeAreaScores,
    chartScores: [...state.dailyHistory]
      .slice(-7)
      .map((day) => day.dayScore)
      .concat([state.stats.dayScore])
      .slice(-7)
  };
}
