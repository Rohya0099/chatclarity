import { calculateCompletionStats } from "@/lib/gamification/score";
import { calculateTotalXp } from "@/lib/gamification/xp";
import {
  calculateGoalAlignmentPercent,
  getActiveGoals,
  getCompletedGoals
} from "@/lib/goals/goal-utils";
import { generateRecurringTasksForState } from "@/lib/planning/recurring";
import { getTodayKey } from "@/lib/planning/week-utils";
import type {
  DailyHistory,
  NexusLocalState
} from "@/lib/types/nexus-types";

export { getTodayKey } from "@/lib/planning/week-utils";

export type WeeklySummary = {
  averageDayScore: number;
  totalXpEarned: number;
  totalCompletedTasks: number;
  totalCompletedHabits: number;
  bestDay: DailyHistory | null;
  weakestDay: DailyHistory | null;
  days: DailyHistory[];
};

export function shouldResetDailyState(
  lastActiveDate: string | null | undefined,
  todayKey = getTodayKey()
): boolean {
  return Boolean(lastActiveDate) && lastActiveDate !== todayKey;
}

export function createDailySnapshot(
  state: NexusLocalState,
  date = state.lastActiveDate || getTodayKey()
): DailyHistory {
  const now = new Date().toISOString();
  const completion = calculateCompletionStats(state.tasks, state.habits);
  const review = state.dailyReviews.find((item) => item.date === date);

  return {
    id: `history-${date}`,
    date,
    dayScore: completion.dayScore,
    xpEarned: calculateTotalXp(state.tasks, state.habits),
    tasksCompleted: completion.completedTasks,
    totalTasks: completion.totalTasks,
    habitsCompleted: completion.completedHabits,
    totalHabits: completion.totalHabits,
    completedTaskTitles: state.tasks
      .filter((task) => task.completed)
      .map((task) => task.title),
    completedHabitTitles: state.habits
      .filter((habit) => habit.completedToday)
      .map((habit) => habit.title),
    missionText:
      state.dailyMission.date === date ? state.dailyMission.text : "",
    reviewCompleted: Boolean(review),
    mood: review?.mood ?? null,
    energy: review?.energy ?? null,
    activeGoalsCount: getActiveGoals(state.goals).length,
    completedGoalsCount: getCompletedGoals(state.goals).length,
    goalAlignmentPercent: calculateGoalAlignmentPercent(state.tasks),
    persona: state.profile.persona,
    mode: state.profile.mode,
    createdAt: now,
    updatedAt: now
  };
}

function upsertDailyHistory(
  dailyHistory: DailyHistory[],
  snapshot: DailyHistory
): DailyHistory[] {
  const existingRecord = dailyHistory.find(
    (record) => record.date === snapshot.date
  );

  if (!existingRecord) {
    return [...dailyHistory, snapshot].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }

  return dailyHistory
    .map((record) =>
      record.date === snapshot.date
        ? {
            ...snapshot,
            createdAt: record.createdAt,
            updatedAt: new Date().toISOString()
          }
        : record
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function resetForNewDay(
  state: NexusLocalState,
  todayKey = getTodayKey()
): NexusLocalState {
  const snapshot = createDailySnapshot(state);

  return {
    ...state,
    tasks: state.tasks.map((task) => ({
      ...task,
      completed: false,
      completedAt: null
    })),
    habits: state.habits.map((habit) => ({
      ...habit,
      completedToday: false,
      lastCompletedAt: null
    })),
    dailyMission: {
      id: `mission-${todayKey}`,
      date: todayKey,
      text: state.tomorrowFocus?.trim() ?? "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    dailyHistory: upsertDailyHistory(state.dailyHistory, snapshot),
    lastActiveDate: todayKey,
    dayStartCompletedForDate: null,
    dayEndCompletedForDate: null,
    updatedAt: new Date().toISOString()
  };
}

export function ensureDailyStateFresh(
  state: NexusLocalState,
  todayKey = getTodayKey()
): NexusLocalState {
  if (!state.lastActiveDate) {
    return {
      ...state,
      lastActiveDate: todayKey
    };
  }

  if (!shouldResetDailyState(state.lastActiveDate, todayKey)) {
    return state;
  }

  return generateRecurringTasksForState(resetForNewDay(state, todayKey), todayKey);
}

export function getCurrentDaySnapshot(state: NexusLocalState): DailyHistory {
  return createDailySnapshot(state, getTodayKey());
}

export function getLastSevenDays(state: NexusLocalState): DailyHistory[] {
  const currentDay = getCurrentDaySnapshot(state);
  const recordsByDate = new Map<string, DailyHistory>();

  state.dailyHistory.forEach((record) => {
    recordsByDate.set(record.date, record);
  });
  recordsByDate.set(currentDay.date, currentDay);

  return Array.from(recordsByDate.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);
}

export function calculateWeeklySummary(state: NexusLocalState): WeeklySummary {
  const days = getLastSevenDays(state);
  const totalXpEarned = days.reduce((total, day) => total + day.xpEarned, 0);
  const totalCompletedTasks = days.reduce(
    (total, day) => total + day.tasksCompleted,
    0
  );
  const totalCompletedHabits = days.reduce(
    (total, day) => total + day.habitsCompleted,
    0
  );
  const averageDayScore =
    days.length > 0
      ? Math.round(
          days.reduce((total, day) => total + day.dayScore, 0) / days.length
        )
      : 0;
  const bestDay = days.reduce<DailyHistory | null>((best, day) => {
    return !best || day.dayScore > best.dayScore ? day : best;
  }, null);
  const weakestDay = days.reduce<DailyHistory | null>((weakest, day) => {
    return !weakest || day.dayScore < weakest.dayScore ? day : weakest;
  }, null);

  return {
    averageDayScore,
    totalXpEarned,
    totalCompletedTasks,
    totalCompletedHabits,
    bestDay,
    weakestDay,
    days
  };
}
