import type { DailyHistory, LifeScoreHistoryRecord, NexusLocalState } from "@/lib/types/nexus-types";

export type BurnoutLevel = "low" | "moderate" | "high" | "critical";

export type BurnoutRiskResult = {
  score: number;
  level: BurnoutLevel;
  signals: string[];
  message: string;
  recommendations: string[];
};

const SIGNALS = {
  overload: "You are taking on too many tasks daily",
  lowCompletion: "Your task completion rate is dropping",
  habitDrop: "Your habit consistency dropped",
  streakBreak: "Your daily rhythm needs a gentle restart",
  reviewGap: "Daily reviews have been inconsistent",
  decliningScore: "Your life score is declining",
  tooManyGoals: "You are carrying too many active goals"
} as const;

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function completionRate(completed: number, total: number): number | null {
  if (total <= 0) {
    return null;
  }

  return completed / total;
}

function recentLifeScoreSlope(history: LifeScoreHistoryRecord[] | undefined): number {
  const points = (history ?? []).slice(-7);
  if (points.length < 2) {
    return 0;
  }

  const first = points[0].score;
  const last = points[points.length - 1].score;
  return (last - first) / (points.length - 1);
}

function recentHistoryReviewRate(history: DailyHistory[]): number | null {
  const recent = history.slice(-7);
  if (!recent.length) {
    return null;
  }

  return recent.filter((day) => day.reviewCompleted).length / recent.length;
}

function addSignal(
  signals: string[],
  scoreParts: number[],
  signal: string,
  points: number
) {
  signals.push(signal);
  scoreParts.push(points);
}

export function classifyBurnoutLevel(score: number): BurnoutLevel {
  if (score <= 30) return "low";
  if (score <= 60) return "moderate";
  if (score <= 80) return "high";
  return "critical";
}

export function getBurnoutSignals(state: NexusLocalState): string[] {
  return analyzeBurnout(state).signals;
}

function analyzeBurnout(state: NexusLocalState): { score: number; signals: string[] } {
  const signals: string[] = [];
  const scoreParts: number[] = [];
  const activeTasks = state.tasks.filter((task) => !task.completed);
  const completedTasks = state.tasks.filter((task) => task.completed);
  const activeHabits = state.habits.filter((habit) => habit.active !== false);
  const incompleteHabits = activeHabits.filter((habit) => !habit.completedToday);
  const activeGoals = state.goals.filter((goal) => !goal.completed);
  const taskRate = completionRate(completedTasks.length, state.tasks.length);
  const habitRate = completionRate(activeHabits.length - incompleteHabits.length, activeHabits.length);
  const reviewRate = recentHistoryReviewRate(state.dailyHistory);
  const lifeScoreSlope = recentLifeScoreSlope(state.lifeScoreHistory);

  if (activeTasks.length >= 10) {
    addSignal(signals, scoreParts, SIGNALS.overload, 22);
  } else if (activeTasks.length >= 7) {
    addSignal(signals, scoreParts, SIGNALS.overload, 14);
  }

  if (taskRate !== null && state.tasks.length >= 4) {
    if (taskRate < 0.35) {
      addSignal(signals, scoreParts, SIGNALS.lowCompletion, 18);
    } else if (taskRate < 0.6) {
      addSignal(signals, scoreParts, SIGNALS.lowCompletion, 10);
    }
  }

  if (habitRate !== null && activeHabits.length >= 2) {
    if (habitRate < 0.4) {
      addSignal(signals, scoreParts, SIGNALS.habitDrop, 17);
    } else if (habitRate < 0.7) {
      addSignal(signals, scoreParts, SIGNALS.habitDrop, 9);
    }
  }

  if (state.stats.streak === 0 && (state.dailyHistory.length >= 2 || activeHabits.length > 0)) {
    addSignal(signals, scoreParts, SIGNALS.streakBreak, 11);
  }

  if (reviewRate !== null && state.dailyHistory.length >= 3 && reviewRate < 0.35) {
    addSignal(signals, scoreParts, SIGNALS.reviewGap, 10);
  }

  if (lifeScoreSlope <= -6) {
    addSignal(signals, scoreParts, SIGNALS.decliningScore, 18);
  } else if (lifeScoreSlope <= -3) {
    addSignal(signals, scoreParts, SIGNALS.decliningScore, 11);
  }

  if (activeGoals.length >= 7) {
    addSignal(signals, scoreParts, SIGNALS.tooManyGoals, 13);
  } else if (activeGoals.length >= 5) {
    addSignal(signals, scoreParts, SIGNALS.tooManyGoals, 8);
  }

  return {
    score: clampScore(scoreParts.reduce((total, points) => total + points, 0)),
    signals
  };
}

function getMessage(level: BurnoutLevel, hasSignals: boolean): string {
  if (!hasSignals) {
    return "No strong overload pattern detected yet. Keep the day simple and consistent.";
  }

  if (level === "critical") {
    return "Your local data shows serious overload signals. Today needs recovery through simplification.";
  }

  if (level === "high") {
    return "Your system is carrying too much pressure. Reduce volume before pushing harder.";
  }

  if (level === "moderate") {
    return "A few early pressure signals are showing. A lighter plan will protect momentum.";
  }

  return "Some small pressure signals are present, but the system still looks manageable.";
}

function buildRecommendations(signals: string[], level: BurnoutLevel): string[] {
  const recommendations: string[] = [];

  if (signals.includes(SIGNALS.overload)) {
    recommendations.push("Reduce tasks to top 3.");
  }

  if (signals.includes(SIGNALS.streakBreak)) {
    recommendations.push("Restart with 1 small habit.");
  }

  if (signals.includes(SIGNALS.decliningScore)) {
    recommendations.push("Focus on consistency, not volume.");
  }

  if (signals.includes(SIGNALS.habitDrop)) {
    recommendations.push("Complete the easiest active habit today.");
  }

  if (signals.includes(SIGNALS.reviewGap)) {
    recommendations.push("Do a 2-minute review tonight.");
  }

  if (signals.includes(SIGNALS.tooManyGoals)) {
    recommendations.push("Pause one low-priority goal for this week.");
  }

  if (!recommendations.length) {
    recommendations.push(
      level === "low"
        ? "Keep the plan narrow and repeatable."
        : "Remove one nonessential commitment today."
    );
  }

  return Array.from(new Set(recommendations)).slice(0, 3);
}

export function calculateBurnoutRisk(state: NexusLocalState): BurnoutRiskResult {
  const analysis = analyzeBurnout(state);
  const level = classifyBurnoutLevel(analysis.score);

  return {
    score: analysis.score,
    level,
    signals: analysis.signals,
    message: getMessage(level, analysis.signals.length > 0),
    recommendations: buildRecommendations(analysis.signals, level)
  };
}
