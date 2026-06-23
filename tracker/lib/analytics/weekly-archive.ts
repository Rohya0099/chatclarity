import { getCurrentDaySnapshot } from "@/lib/history/daily-history";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import type { DailyHistory, NexusLocalState } from "@/lib/types/nexus-types";

export type WeeklyArchive = {
  weekStart: string;
  weekEnd: string;
  averageScore: number;
  totalXp: number;
  totalTasksCompleted: number;
  totalHabitsCompleted: number;
  reviewsCompleted: number;
  bestDay: DailyHistory | null;
  weakestDay: DailyHistory | null;
};

export function groupDailyHistoryByWeek(
  history: DailyHistory[]
): Record<string, DailyHistory[]> {
  return history.reduce<Record<string, DailyHistory[]>>((groups, day) => {
    const weekStart = getWeekStart(day.date);
    groups[weekStart] = [...(groups[weekStart] ?? []), day];
    return groups;
  }, {});
}

function calculateArchiveForWeek(
  weekStart: string,
  days: DailyHistory[]
): WeeklyArchive {
  const sortedDays = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const bestDay = sortedDays.reduce<DailyHistory | null>(
    (best, day) => (!best || day.dayScore > best.dayScore ? day : best),
    null
  );
  const weakestDay = sortedDays.reduce<DailyHistory | null>(
    (weakest, day) => (!weakest || day.dayScore < weakest.dayScore ? day : weakest),
    null
  );

  return {
    weekStart,
    weekEnd: getWeekEnd(weekStart),
    averageScore:
      sortedDays.length > 0
        ? Math.round(
            sortedDays.reduce((total, day) => total + day.dayScore, 0) /
              sortedDays.length
          )
        : 0,
    totalXp: sortedDays.reduce((total, day) => total + day.xpEarned, 0),
    totalTasksCompleted: sortedDays.reduce(
      (total, day) => total + day.tasksCompleted,
      0
    ),
    totalHabitsCompleted: sortedDays.reduce(
      (total, day) => total + day.habitsCompleted,
      0
    ),
    reviewsCompleted: sortedDays.filter((day) => day.reviewCompleted).length,
    bestDay,
    weakestDay
  };
}

export function calculateWeeklyArchive(
  history: DailyHistory[]
): WeeklyArchive[] {
  const groups = groupDailyHistoryByWeek(history);

  return Object.entries(groups)
    .map(([weekStart, days]) => calculateArchiveForWeek(weekStart, days))
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

export function getCurrentWeekArchive(state: NexusLocalState): WeeklyArchive {
  const current = getCurrentDaySnapshot(state);
  const weekStart = getWeekStart();
  const days = [
    ...state.dailyHistory.filter(
      (day) => getWeekStart(day.date) === weekStart && day.date !== current.date
    ),
    current
  ];

  return calculateArchiveForWeek(weekStart, days);
}

export function getPastWeeks(state: NexusLocalState): WeeklyArchive[] {
  const currentWeek = getWeekStart();

  return calculateWeeklyArchive(state.dailyHistory).filter(
    (week) => week.weekStart !== currentWeek
  );
}
