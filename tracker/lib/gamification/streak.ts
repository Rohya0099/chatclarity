import { getTodayKey } from "@/lib/history/daily-history";
import type { DailyHistory } from "@/lib/types/nexus-types";

export type StreakStatus = {
  streak: number;
  status: "active" | "at-risk" | "broken";
  message: string;
};

const SUCCESS_SCORE = 70;

export function isStreakActive(dayScore: number): boolean {
  return dayScore >= SUCCESS_SCORE;
}

export function calculateDisplayStreak(dayScore: number): number {
  return isStreakActive(dayScore) ? 1 : 0;
}

function addDays(dateKey: string, amount: number): string {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + amount);
  return getTodayKey(date);
}

export function calculateCurrentStreak(
  dailyHistory: DailyHistory[],
  currentDayScore: number
): number {
  const recordsByDate = new Map<string, DailyHistory>();

  dailyHistory.forEach((record) => {
    recordsByDate.set(record.date, record);
  });

  let cursor = getTodayKey();
  let streak = 0;

  if (isStreakActive(currentDayScore)) {
    streak += 1;
  }

  cursor = addDays(cursor, -1);

  while (true) {
    const record = recordsByDate.get(cursor);

    if (!record || !isStreakActive(record.dayScore)) {
      break;
    }

    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

export function getStreakStatus(
  dailyHistory: DailyHistory[],
  currentDayScore: number
): StreakStatus {
  const streak = calculateCurrentStreak(dailyHistory, currentDayScore);
  const todaySuccessful = isStreakActive(currentDayScore);
  const yesterdayKey = addDays(getTodayKey(), -1);
  const dayBeforeYesterdayKey = addDays(getTodayKey(), -2);
  const yesterday = dailyHistory.find((record) => record.date === yesterdayKey);
  const dayBeforeYesterday = dailyHistory.find(
    (record) => record.date === dayBeforeYesterdayKey
  );
  const yesterdayFailed = yesterday ? !isStreakActive(yesterday.dayScore) : false;
  const dayBeforeYesterdayFailed = dayBeforeYesterday
    ? !isStreakActive(dayBeforeYesterday.dayScore)
    : false;

  if (todaySuccessful) {
    return {
      streak,
      status: "active",
      message: "Momentum is active. Keep the rhythm alive."
    };
  }

  if (yesterdayFailed && dayBeforeYesterdayFailed) {
    return {
      streak: 0,
      status: "broken",
      message: "Momentum is slipping. Restart with one small action."
    };
  }

  return {
    streak,
    status: "at-risk",
    message: "Momentum is slipping. Complete one focused action to recover."
  };
}
