import { getTodayKey } from "@/lib/planning/week-utils";
import type { Goal, GoalProgressLog } from "@/lib/types/nexus-types";

export type GoalMomentum = {
  goal: Goal;
  status: "improving" | "stalled" | "completed" | "new";
  lastChangeDate: string | null;
};

function daysBetween(dateKey: string, todayKey = getTodayKey()): number {
  const start = new Date(`${dateKey}T00:00:00`).getTime();
  const end = new Date(`${todayKey}T00:00:00`).getTime();
  return Math.floor((end - start) / 86400000);
}

export function createGoalProgressLog(
  goal: Goal,
  previousProgress: number,
  newProgress: number
): GoalProgressLog | null {
  if (previousProgress === newProgress) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id: `goal-log-${goal.id}-${now}`,
    goalId: goal.id,
    goalTitle: goal.title,
    previousProgress,
    newProgress,
    date: getTodayKey(),
    createdAt: now
  };
}

export function getGoalProgressLogs(
  logs: GoalProgressLog[],
  goalId: string
): GoalProgressLog[] {
  return logs
    .filter((log) => log.goalId === goalId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getGoalMomentum(
  goals: Goal[],
  logs: GoalProgressLog[],
  todayKey = getTodayKey()
): GoalMomentum[] {
  return goals.map((goal) => {
    if (goal.completed) {
      return { goal, status: "completed", lastChangeDate: null };
    }

    if (daysBetween(goal.createdAt.slice(0, 10), todayKey) <= 3) {
      return { goal, status: "new", lastChangeDate: null };
    }

    const latest = getGoalProgressLogs(logs, goal.id)[0];

    if (latest && latest.newProgress > latest.previousProgress && daysBetween(latest.date, todayKey) <= 7) {
      return { goal, status: "improving", lastChangeDate: latest.date };
    }

    return {
      goal,
      status: "stalled",
      lastChangeDate: latest?.date ?? null
    };
  });
}

export function getStalledGoals(
  goals: Goal[],
  logs: GoalProgressLog[],
  todayKey = getTodayKey()
): Goal[] {
  return getGoalMomentum(goals, logs, todayKey)
    .filter((item) => item.status === "stalled")
    .map((item) => item.goal);
}
