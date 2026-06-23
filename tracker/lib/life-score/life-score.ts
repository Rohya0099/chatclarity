import { calculateLifeAreaScores } from "@/lib/life-areas/life-area-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type LifeScoreAreaKey =
  | "taskExecution"
  | "habitConsistency"
  | "goalProgress"
  | "dailyReviews"
  | "weeklyPlanning"
  | "lifeAreasBalance"
  | "streakConsistency"
  | "learningMissionActivity";

export type LifeScoreBreakdownItem = {
  key: LifeScoreAreaKey;
  label: string;
  score: number;
  max: number;
  percent: number;
  message: string;
};

export type LifeScoreResult = {
  score: number;
  grade: string;
  message: string;
  breakdown: LifeScoreBreakdownItem[];
  strongestArea: LifeScoreBreakdownItem | null;
  weakestArea: LifeScoreBreakdownItem | null;
  missingDataWarnings: string[];
};

const weights: Record<LifeScoreAreaKey, number> = {
  taskExecution: 180,
  habitConsistency: 180,
  goalProgress: 160,
  dailyReviews: 100,
  weeklyPlanning: 100,
  lifeAreasBalance: 120,
  streakConsistency: 80,
  learningMissionActivity: 80
};

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function weightedScore(percent: number, max: number): number {
  return Math.round((clampPercent(percent) / 100) * max);
}

function item(
  key: LifeScoreAreaKey,
  label: string,
  percent: number,
  message: string
): LifeScoreBreakdownItem {
  const max = weights[key];
  return {
    key,
    label,
    score: weightedScore(percent, max),
    max,
    percent: clampPercent(percent),
    message
  };
}

export function calculateLifeScoreBreakdown(state: NexusLocalState): LifeScoreBreakdownItem[] {
  const completedTasks = state.tasks.filter((task) => task.completed).length;
  const taskPercent = state.tasks.length
    ? (completedTasks / state.tasks.length) * 100
    : 0;
  const activeHabits = state.habits.filter((habit) => habit.active !== false);
  const completedHabits = activeHabits.filter((habit) => habit.completedToday).length;
  const habitPercent = activeHabits.length
    ? (completedHabits / activeHabits.length) * 100
    : 0;
  const goalPercent = state.goals.length
    ? state.goals.reduce((sum, goal) => sum + goal.progress, 0) / state.goals.length
    : 0;
  const recentReviews = state.dailyReviews.slice(-7);
  const reviewPercent = Math.min(100, (recentReviews.length / 7) * 100);
  const weeklyPlan = state.weeklyPlans[0];
  const weeklyPlanSignals = weeklyPlan
    ? [
        weeklyPlan.focus,
        ...weeklyPlan.priorities,
        weeklyPlan.notes,
        ...weeklyPlan.plannedTaskIds,
        ...weeklyPlan.plannedHabitIds,
        ...weeklyPlan.linkedGoalIds
      ].filter(Boolean).length
    : 0;
  const weeklyPercent = weeklyPlan ? Math.min(100, weeklyPlanSignals * 16) : 0;
  const lifeAreaScores = calculateLifeAreaScores({
    goals: state.goals,
    tasks: state.tasks,
    habits: state.habits,
    reviews: state.dailyReviews
  });
  const activeLifeAreas = lifeAreaScores.filter((area) => area.score > 0);
  const averageLifeArea = activeLifeAreas.length
    ? activeLifeAreas.reduce((sum, area) => sum + area.score, 0) / activeLifeAreas.length
    : 0;
  const balancePenalty = activeLifeAreas.length > 1
    ? Math.max(...activeLifeAreas.map((area) => area.score)) -
      Math.min(...activeLifeAreas.map((area) => area.score))
    : 30;
  const balancePercent = Math.max(0, averageLifeArea - balancePenalty * 0.25);
  const streakPercent = Math.min(100, state.stats.streak * 14);
  const missionSignals = [
    state.dailyMission.text,
    state.missionOfTheDay,
    state.goalPulse,
    ...state.tasks.filter((task) =>
      /learn|study|read|practice|course|write|create|mission/i.test(task.title)
    ).map((task) => task.title)
  ].filter((value) => typeof value === "string" && value.trim().length > 0);
  const missionPercent = Math.min(100, missionSignals.length * 20);

  return [
    item("taskExecution", "Task execution", taskPercent, state.tasks.length ? `${completedTasks}/${state.tasks.length} tasks complete` : "Not enough task data yet"),
    item("habitConsistency", "Habit consistency", habitPercent, activeHabits.length ? `${completedHabits}/${activeHabits.length} active habits complete today` : "Not enough habit data yet"),
    item("goalProgress", "Goal progress", goalPercent, state.goals.length ? "Average progress across goals" : "Not enough goal data yet"),
    item("dailyReviews", "Daily reviews", reviewPercent, recentReviews.length ? `${recentReviews.length}/7 recent reviews` : "Not enough review data yet"),
    item("weeklyPlanning", "Weekly planning", weeklyPercent, weeklyPlan ? "Weekly plan signals detected" : "Not enough weekly planning data yet"),
    item("lifeAreasBalance", "Life areas balance", balancePercent, activeLifeAreas.length ? "Based on local life-area spread" : "Not enough life-area data yet"),
    item("streakConsistency", "Rhythm consistency", streakPercent, state.stats.streak ? `${state.stats.streak} day rhythm` : "No active rhythm yet"),
    item("learningMissionActivity", "Learning/mission activity", missionPercent, missionSignals.length ? "Mission or learning signals found" : "Not enough mission activity yet")
  ];
}

export function getLifeScoreGrade(score: number): string {
  if (score >= 900) return "Legendary";
  if (score >= 750) return "Elite";
  if (score >= 600) return "Strong";
  if (score >= 400) return "Building";
  if (score >= 200) return "Awakening";
  return "Starting";
}

export function getLifeScoreMessage(score: number): string {
  if (score >= 900) return "Your system is firing across nearly every local signal.";
  if (score >= 750) return "You have elite momentum. Protect the habits behind it.";
  if (score >= 600) return "Your personal system is strong and visibly compounding.";
  if (score >= 400) return "You are building the base. A few consistent loops will lift this fast.";
  if (score >= 200) return "Your system is waking up. Pick one area and repeat it daily.";
  return "Not enough data yet. Start with one task, one habit, and one review.";
}

export function calculateNexusLifeScore(state: NexusLocalState): LifeScoreResult {
  const breakdown = calculateLifeScoreBreakdown(state);
  const score = Math.max(0, Math.min(1000, breakdown.reduce((sum, part) => sum + part.score, 0)));
  const grade = getLifeScoreGrade(score);
  const sorted = [...breakdown].sort((a, b) => b.percent - a.percent);
  const missingDataWarnings = breakdown
    .filter((part) => part.percent === 0 && part.message.startsWith("Not enough"))
    .map((part) => part.message);

  return {
    score,
    grade,
    message: getLifeScoreMessage(score),
    breakdown,
    strongestArea: sorted[0] ?? null,
    weakestArea: [...breakdown].sort((a, b) => a.percent - b.percent)[0] ?? null,
    missingDataWarnings
  };
}

export function getLifeScoreTrend(history: Array<{ score: number }>): "up" | "down" | "flat" | "new" {
  if (history.length < 2) {
    return "new";
  }

  const previous = history[history.length - 2].score;
  const latest = history[history.length - 1].score;
  if (latest > previous + 10) return "up";
  if (latest < previous - 10) return "down";
  return "flat";
}
