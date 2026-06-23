import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import { calculateBurnoutRisk } from "@/lib/burnout/burnout-engine";
import { getCriticalHabit, sortTasksByPriority } from "@/lib/priority/priority-engine";
import type { LifeScoreHistoryRecord, NexusLocalState } from "@/lib/types/nexus-types";

export type FutureProjectionPoint = {
  day: number;
  score: number;
};

export type FutureProjectionRange = 7 | 30 | 90;

function clampScore(score: number): number {
  return Math.max(0, Math.min(1000, Math.round(score)));
}

function clampDays(days: number): FutureProjectionRange {
  if (days >= 90) return 90;
  if (days >= 30) return 30;
  return 7;
}

export function calculateTrendSlope(history: Array<Pick<LifeScoreHistoryRecord, "score">>): number {
  const points = history.slice(-14);
  if (points.length < 2) {
    return 0;
  }

  const first = points[0].score;
  const last = points[points.length - 1].score;
  return (last - first) / (points.length - 1);
}

export function simulateDeclineRate(state: NexusLocalState): number {
  const activeHabits = state.habits.filter((habit) => habit.active !== false);
  const incompleteHabits = activeHabits.filter((habit) => !habit.completedToday).length;
  const openTasks = state.tasks.filter((task) => !task.completed).length;
  const neglectedGoals = state.goals.filter((goal) => !goal.completed && goal.progress < 25).length;
  const reviewGap = state.dailyReviews.slice(-7).length < 2 ? 0.35 : 0;
  const streakGap = state.stats.streak === 0 ? 0.35 : 0;

  return Math.min(
    3,
    incompleteHabits * 0.35 + openTasks * 0.08 + neglectedGoals * 0.22 + reviewGap + streakGap
  );
}

export function simulateImprovementRate(state: NexusLocalState): number {
  const topTasks = sortTasksByPriority(
    state.tasks.filter((task) => !task.completed),
    state
  ).slice(0, 3).length;
  const criticalHabit = getCriticalHabit(state);
  const reviewBoost = state.dailyReviews.slice(-7).length >= 3 ? 0.35 : 0.55;
  const habitBoost = criticalHabit ? 0.75 : 0.25;
  const taskBoost = topTasks * 0.45;
  const streakBoost = state.stats.streak > 0 ? 0.3 : 0.55;
  const burnoutRisk = calculateBurnoutRisk(state);
  const burnoutDrag = burnoutRisk.level === "critical"
    ? 0.55
    : burnoutRisk.level === "high"
      ? 0.72
      : burnoutRisk.level === "moderate"
        ? 0.9
        : 1;

  return Math.min(5, (1.2 + taskBoost + habitBoost + reviewBoost + streakBoost) * burnoutDrag);
}

function projectFromRate(startScore: number, days: number, rate: number): FutureProjectionPoint[] {
  const range = clampDays(days);
  return Array.from({ length: range }, (_, index) => {
    const day = index + 1;
    const curve = Math.sqrt(day / range);
    return {
      day,
      score: clampScore(startScore + rate * day * (0.75 + curve * 0.25))
    };
  });
}

export function projectLifeScoreCurrent(
  state: NexusLocalState,
  days: number
): FutureProjectionPoint[] {
  const currentScore = calculateNexusLifeScore(state).score;
  const slope = calculateTrendSlope(state.lifeScoreHistory ?? []);
  const decline = simulateDeclineRate(state);
  const netRate = Math.max(-4, Math.min(3, slope - decline));
  return projectFromRate(currentScore, days, netRate);
}

export function projectLifeScoreOptimized(
  state: NexusLocalState,
  days: number
): FutureProjectionPoint[] {
  const currentScore = calculateNexusLifeScore(state).score;
  const current = projectLifeScoreCurrent(state, days);
  const improvementRate = simulateImprovementRate(state);
  const optimized = projectFromRate(currentScore, days, improvementRate);

  return optimized.map((point, index) => ({
    ...point,
    score: Math.max(point.score, current[index]?.score ?? point.score)
  }));
}

export function hasEnoughProjectionData(state: NexusLocalState): boolean {
  return (state.lifeScoreHistory?.length ?? 0) >= 2 || state.tasks.length > 0 || state.habits.length > 0;
}

export function getFutureConstraintMessage(state: NexusLocalState): string | null {
  const burnoutRisk = calculateBurnoutRisk(state);

  if (burnoutRisk.level === "high" || burnoutRisk.level === "critical") {
    return "Your growth is limited by overload.";
  }

  return null;
}
