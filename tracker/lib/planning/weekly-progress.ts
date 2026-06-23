import { getCurrentDaySnapshot } from "@/lib/history/daily-history";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type WeeklyProgress = {
  averageDayScore: number;
  xpEarned: number;
  tasksCompleted: number;
  habitsCompleted: number;
  linkedGoalsCount: number;
  priorityCompletionEstimate: number;
};

export function calculateWeeklyProgress(state: NexusLocalState): WeeklyProgress {
  const start = getWeekStart();
  const end = getWeekEnd();
  const current = getCurrentDaySnapshot(state);
  const records = [...state.dailyHistory.filter((day) => day.date >= start && day.date <= end), current];
  const unique = Array.from(new Map(records.map((day) => [day.date, day])).values());
  const plan = state.weeklyPlans.find((item) => item.weekStart === start);
  const completedPriorityCount =
    plan?.priorities.filter((priority) => priority.trim().length > 0).length ?? 0;

  return {
    averageDayScore:
      unique.length > 0
        ? Math.round(unique.reduce((total, day) => total + day.dayScore, 0) / unique.length)
        : 0,
    xpEarned: unique.reduce((total, day) => total + day.xpEarned, 0),
    tasksCompleted: unique.reduce((total, day) => total + day.tasksCompleted, 0),
    habitsCompleted: unique.reduce((total, day) => total + day.habitsCompleted, 0),
    linkedGoalsCount: plan?.linkedGoalIds.length ?? 0,
    priorityCompletionEstimate:
      plan && plan.priorities.length > 0
        ? Math.round((completedPriorityCount / 3) * 100)
        : 0
  };
}
