import { getTaskXpValue } from "@/lib/gamification/xp";
import { getLifeScoreGrade } from "@/lib/life-score/life-score";
import { getTodayKey, getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import type {
  DailyHistory,
  DailyReview,
  Goal,
  GoalProgressLog,
  Habit,
  LifeScoreHistoryRecord,
  NexusLocalState,
  RecurringTaskTemplate,
  ReviewRating,
  Task,
  WeeklyPlan
} from "@/lib/types/nexus-types";

type DayPattern = {
  phase: "motivation" | "drop" | "burnout" | "recovery" | "stable";
  tasksCompleted: number;
  totalTasks: number;
  habitsCompleted: number;
  totalHabits: number;
  mood: ReviewRating;
  energy: ReviewRating;
  lifeScore: number;
  reviewCompleted: boolean;
  goalProgress: number;
};

const taskTitles = [
  "Plan top 3 priorities",
  "Complete focused work block",
  "Review weekly goal",
  "Study skill lesson",
  "Walk for 20 minutes",
  "Clean inbox",
  "Prepare tomorrow plan",
  "Write project notes",
  "Update finance tracker",
  "Practice deep work"
];

const habitTitles = [
  "Morning walk",
  "Read 10 pages",
  "Evening review",
  "Drink water",
  "No phone first 30 minutes"
];

const goalsSeed: Array<Pick<Goal, "id" | "title" | "category" | "lifeArea" | "timeframe">> = [
  { id: "demo-goal-health", title: "Rebuild steady health rhythm", category: "health", lifeArea: "Health", timeframe: "monthly" },
  { id: "demo-goal-career", title: "Ship one meaningful project", category: "career", lifeArea: "Career", timeframe: "monthly" },
  { id: "demo-goal-learning", title: "Complete a focused learning sprint", category: "learning", lifeArea: "Learning", timeframe: "monthly" },
  { id: "demo-goal-discipline", title: "Protect a simple daily routine", category: "personal", lifeArea: "Discipline", timeframe: "monthly" }
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isoForDate(dateKey: string, hour = 8): string {
  return `${dateKey}T${String(hour).padStart(2, "0")}:00:00.000`;
}

function scoreForDay(day: number, totalDays: number): number {
  if (day <= 5) return 520 + day * 28;
  if (day <= 10) return 660 - (day - 5) * 22;
  if (day <= 15) return 550 - (day - 10) * 34;
  if (day <= 20) return 390 + (day - 15) * 32;
  if (day <= 30) return 550 + (day - 20) * 11;

  const remainingProgress = (day - 30) / Math.max(1, totalDays - 30);
  const wave = Math.sin(day / 3) * 18;
  return 660 + remainingProgress * 90 + wave;
}

function patternForDay(day: number, totalDays: number): DayPattern {
  if (day <= 5) {
    return {
      phase: "motivation",
      tasksCompleted: day % 2 === 0 ? 7 : 6,
      totalTasks: 8,
      habitsCompleted: 5,
      totalHabits: 5,
      mood: day <= 2 ? 4 : 5,
      energy: 5,
      lifeScore: clamp(scoreForDay(day, totalDays), 0, 1000),
      reviewCompleted: true,
      goalProgress: 8 + day * 3
    };
  }

  if (day <= 10) {
    return {
      phase: "drop",
      tasksCompleted: day % 2 === 0 ? 4 : 5,
      totalTasks: 7,
      habitsCompleted: day % 3 === 0 ? 2 : 3,
      totalHabits: 5,
      mood: 3,
      energy: day >= 9 ? 2 : 3,
      lifeScore: clamp(scoreForDay(day, totalDays), 0, 1000),
      reviewCompleted: day !== 8,
      goalProgress: 24 + (day - 5) * 2
    };
  }

  if (day <= 15) {
    return {
      phase: "burnout",
      tasksCompleted: day % 2 === 0 ? 1 : 2,
      totalTasks: 8,
      habitsCompleted: day === 13 ? 0 : 1,
      totalHabits: 5,
      mood: day >= 13 ? 1 : 2,
      energy: 1,
      lifeScore: clamp(scoreForDay(day, totalDays), 0, 1000),
      reviewCompleted: day === 11 || day === 15,
      goalProgress: 34 + (day - 10)
    };
  }

  if (day <= 20) {
    return {
      phase: "recovery",
      tasksCompleted: 3,
      totalTasks: 5,
      habitsCompleted: day % 2 === 0 ? 4 : 3,
      totalHabits: 5,
      mood: day >= 19 ? 4 : 3,
      energy: day >= 18 ? 3 : 2,
      lifeScore: clamp(scoreForDay(day, totalDays), 0, 1000),
      reviewCompleted: true,
      goalProgress: 40 + (day - 15) * 3
    };
  }

  return {
    phase: "stable",
    tasksCompleted: day % 5 === 0 ? 3 : 4,
    totalTasks: 6,
    habitsCompleted: day % 6 === 0 ? 3 : 4,
    totalHabits: 5,
    mood: day % 9 === 0 ? 3 : 4,
    energy: day % 8 === 0 ? 3 : 4,
    lifeScore: clamp(scoreForDay(day, totalDays), 0, 1000),
    reviewCompleted: day % 7 !== 0,
    goalProgress: clamp(55 + (day - 20) * 1.4, 0, 92)
  };
}

function buildScoreBreakdown(pattern: DayPattern): Record<string, number> {
  const taskPercent = (pattern.tasksCompleted / pattern.totalTasks) * 100;
  const habitPercent = (pattern.habitsCompleted / pattern.totalHabits) * 100;

  return {
    taskExecution: clamp(taskPercent * 1.8, 0, 180),
    habitConsistency: clamp(habitPercent * 1.8, 0, 180),
    goalProgress: clamp(pattern.goalProgress * 1.6, 0, 160),
    dailyReviews: pattern.reviewCompleted ? 90 : 25,
    weeklyPlanning: pattern.phase === "burnout" ? 35 : 85,
    lifeAreasBalance: pattern.phase === "burnout" ? 48 : pattern.phase === "recovery" ? 76 : 88,
    streakConsistency: pattern.habitsCompleted >= 3 ? 70 : pattern.habitsCompleted >= 1 ? 24 : 0,
    learningMissionActivity: pattern.tasksCompleted >= 3 ? 72 : 30
  };
}

function buildDailyHistory(dateKey: string, day: number, pattern: DayPattern): DailyHistory {
  const completedTaskTitles = taskTitles.slice(0, pattern.tasksCompleted);
  const completedHabitTitles = habitTitles.slice(0, pattern.habitsCompleted);

  return {
    id: `demo-history-${dateKey}`,
    date: dateKey,
    dayScore: clamp(pattern.lifeScore / 10, 0, 100),
    xpEarned: pattern.tasksCompleted * 20 + pattern.habitsCompleted * 12,
    tasksCompleted: pattern.tasksCompleted,
    totalTasks: pattern.totalTasks,
    habitsCompleted: pattern.habitsCompleted,
    totalHabits: pattern.totalHabits,
    completedTaskTitles,
    completedHabitTitles,
    missionText:
      pattern.phase === "burnout"
        ? "Reduce scope and protect one recovery action."
        : pattern.phase === "recovery"
          ? "Rebuild consistency with a lighter plan."
          : "Execute the top priorities with steady focus.",
    reviewCompleted: pattern.reviewCompleted,
    mood: pattern.mood,
    energy: pattern.energy,
    activeGoalsCount: goalsSeed.length,
    completedGoalsCount: 0,
    goalAlignmentPercent: pattern.phase === "burnout" ? 35 : pattern.phase === "drop" ? 54 : 72,
    persona: "Custom",
    mode: "simple",
    createdAt: isoForDate(dateKey, 21),
    updatedAt: isoForDate(dateKey, 21)
  };
}

function buildReview(dateKey: string, pattern: DayPattern): DailyReview | null {
  if (!pattern.reviewCompleted) return null;

  const phaseCopy = {
    motivation: {
      wins: "Strong start, tasks moved quickly, habits felt easy.",
      challenges: "Need to avoid overloading the plan.",
      lesson: "Momentum is useful, but volume needs limits.",
      tomorrowFocus: "Keep the top 3 visible."
    },
    drop: {
      wins: "Kept some core work moving despite lower energy.",
      challenges: "A few habits slipped when the day got crowded.",
      lesson: "A lighter checklist protects consistency.",
      tomorrowFocus: "Finish one important task before adding more."
    },
    burnout: {
      wins: "Noticed the overload instead of forcing more.",
      challenges: "Energy was low and task volume was too high.",
      lesson: "Recovery is part of the system.",
      tomorrowFocus: "Reduce to one task and one easy habit."
    },
    recovery: {
      wins: "Smaller plan made habits easier to repeat.",
      challenges: "Confidence is rebuilding slowly.",
      lesson: "Consistency beats intensity after burnout.",
      tomorrowFocus: "Repeat the simple routine."
    },
    stable: {
      wins: "Steady execution and habits stayed realistic.",
      challenges: "Avoid drifting into too many goals at once.",
      lesson: "Moderate consistency compounds.",
      tomorrowFocus: "Protect the routine and review tonight."
    }
  }[pattern.phase];

  return {
    date: dateKey,
    mood: pattern.mood,
    energy: pattern.energy,
    createdAt: isoForDate(dateKey, 21),
    updatedAt: isoForDate(dateKey, 21),
    ...phaseCopy
  };
}

function buildCurrentTasks(lastPattern: DayPattern, todayKey: string): Task[] {
  const total = lastPattern.phase === "burnout"
    ? 12
    : Math.max(lastPattern.totalTasks, 6);

  return Array.from({ length: total }, (_, index) => {
    const completed = index < lastPattern.tasksCompleted;
    const priority = index < 2 ? "high" : index < 5 ? "medium" : "low";
    return {
      id: `demo-task-current-${index}`,
      title: taskTitles[index % taskTitles.length],
      completed,
      priority,
      personaCategory: "Custom",
      xpValue: getTaskXpValue(priority),
      goalId: goalsSeed[index % goalsSeed.length].id,
      recurrence: "none",
      createdAt: isoForDate(todayKey, 8),
      completedAt: completed ? isoForDate(todayKey, 17) : null
    };
  });
}

function buildCurrentHabits(lastPattern: DayPattern, todayKey: string): Habit[] {
  return habitTitles.map((title, index) => {
    const completedToday = index < lastPattern.habitsCompleted;
    return {
      id: `demo-habit-${index}`,
      title,
      completedToday,
      streak: completedToday ? Math.max(1, lastPattern.phase === "stable" ? 8 - (index % 3) : 2) : 0,
      createdAt: isoForDate(todayKey, 7),
      lastCompletedAt: completedToday ? isoForDate(todayKey, 18) : null,
      recurrence: "daily",
      active: true
    };
  });
}

function buildGoals(finalProgress: number, todayKey: string): Goal[] {
  return goalsSeed.map((goal, index) => {
    const progress = clamp(finalProgress - index * 8, 8, 96);
    return {
      ...goal,
      progress,
      completed: progress >= 100,
      createdAt: isoForDate(todayKey, 8),
      updatedAt: isoForDate(todayKey, 18)
    };
  });
}

function buildGoalLogs(days: Array<{ dateKey: string; pattern: DayPattern }>): GoalProgressLog[] {
  return days
    .filter((_, index) => index % 3 === 0)
    .flatMap(({ dateKey, pattern }, index) => {
      const goal = goalsSeed[index % goalsSeed.length];
      const previousProgress = clamp(pattern.goalProgress - 4, 0, 100);
      const newProgress = clamp(pattern.goalProgress, 0, 100);
      return [{
        id: `demo-goal-log-${dateKey}-${goal.id}`,
        goalId: goal.id,
        goalTitle: goal.title,
        previousProgress,
        newProgress,
        date: dateKey,
        createdAt: isoForDate(dateKey, 18)
      }];
    });
}

function buildWeeklyPlans(days: Array<{ dateKey: string }>, goals: Goal[], tasks: Task[], habits: Habit[]): WeeklyPlan[] {
  const weekStarts = Array.from(new Set(days.map(({ dateKey }) => getWeekStart(dateKey))));

  return weekStarts.slice(-13).map((weekStart, index) => ({
    id: `demo-weekly-plan-${weekStart}`,
    weekStart,
    weekEnd: getWeekEnd(weekStart),
    focus: index < 2 ? "Find sustainable baseline" : index < 4 ? "Recover with fewer tasks" : "Protect steady execution",
    priorities: ["Top 3 tasks only", "Complete core habits", "Review before shutdown"],
    notes: "Generated demo plan for public preview analytics testing.",
    plannedTaskIds: tasks.slice(0, 3).map((task) => task.id),
    plannedHabitIds: habits.slice(0, 3).map((habit) => habit.id),
    linkedGoalIds: goals.slice(0, 2).map((goal) => goal.id),
    createdAt: isoForDate(weekStart, 8),
    updatedAt: isoForDate(weekStart, 8)
  }));
}

function buildRecurringTemplates(todayKey: string, goals: Goal[]): RecurringTaskTemplate[] {
  return [
    {
      id: "demo-recurring-weekly-review",
      title: "Weekly review and reset",
      priority: "medium",
      personaCategory: "custom",
      goalId: goals[3]?.id,
      recurrence: "weekly",
      active: true,
      createdAt: isoForDate(todayKey, 8),
      updatedAt: isoForDate(todayKey, 8),
      lastGeneratedAt: getWeekStart(todayKey)
    }
  ];
}

function generateState(days: number, endDay: number): NexusLocalState {
  const totalDays = clamp(days, 30, 90);
  const visibleDays = clamp(endDay, 1, totalDays);
  const today = new Date(`${getTodayKey()}T00:00:00`);
  const start = addDays(today, -(visibleDays - 1));
  const dayRows = Array.from({ length: visibleDays }, (_, index) => {
    const day = index + 1;
    const dateKey = getTodayKey(addDays(start, index));
    return {
      dateKey,
      pattern: patternForDay(day, totalDays)
    };
  });
  const last = dayRows.at(-1) ?? { dateKey: getTodayKey(), pattern: patternForDay(visibleDays, totalDays) };
  const tasks = buildCurrentTasks(last.pattern, last.dateKey);
  const habits = buildCurrentHabits(last.pattern, last.dateKey);
  const goals = buildGoals(last.pattern.goalProgress, last.dateKey);
  const dailyHistory = dayRows.map(({ dateKey, pattern }, index) => buildDailyHistory(dateKey, index + 1, pattern));
  const dailyReviews = dayRows
    .map(({ dateKey, pattern }) => buildReview(dateKey, pattern))
    .filter((review): review is DailyReview => Boolean(review));
  const lifeScoreHistory: LifeScoreHistoryRecord[] = dayRows.map(({ dateKey, pattern }) => ({
    id: `demo-life-score-${dateKey}`,
    date: dateKey,
    score: pattern.lifeScore,
    grade: getLifeScoreGrade(pattern.lifeScore),
    breakdown: buildScoreBreakdown(pattern),
    createdAt: isoForDate(dateKey, 20)
  }));
  const goalProgressLogs = buildGoalLogs(dayRows);
  const weeklyPlans = buildWeeklyPlans(dayRows, goals, tasks, habits);
  const recurringTaskTemplates = buildRecurringTemplates(last.dateKey, goals);

  return {
    profile: {
      persona: "Custom",
      mode: "simple",
      displayName: "Demo User",
      lifeFocus: "Build a sustainable routine after an intense start.",
      onboardingCompleted: true,
      createdAt: isoForDate(dayRows[0]?.dateKey ?? last.dateKey, 8),
      updatedAt: isoForDate(last.dateKey, 20)
    },
    tasks,
    habits,
    goals,
    goalProgressLogs,
    dailyMission: {
      id: `mission-${last.dateKey}`,
      date: last.dateKey,
      text: last.pattern.phase === "burnout" ? "Recover by doing less, better." : "Protect the routine and finish the top priority.",
      createdAt: isoForDate(last.dateKey, 8),
      updatedAt: isoForDate(last.dateKey, 8)
    },
    dailyReviews,
    weeklyPlans,
    customization: {
      themeColor: "cyan",
      gradientTheme: "cyan-green",
      cardStyle: "hud",
      compactMode: false,
      showAnimations: true,
      borderRadius: "medium",
      widgets: {
        lifeScore: true,
        dayScore: true,
        mission: true,
        tasks: true,
        habits: true,
        goals: true,
        streak: true,
        xp: true,
        analytics: true,
        heatmap: true,
        lifeAreas: true,
        weeklySummary: true
      }
    },
    recurringTaskTemplates,
    dayStartCompletedForDate: last.dateKey,
    dayEndCompletedForDate: last.pattern.reviewCompleted ? last.dateKey : null,
    tomorrowFocus: "Keep tomorrow narrow: one task, one habit, one review.",
    dailyHistory,
    aiInsights: [],
    localAIEnabled: true,
    aiConsent: {
      realAIEnabled: false,
      providerMode: "fake-provider",
      allowedContextCategories: {
        profile: true,
        tasks: true,
        habits: true,
        goals: true,
        history: true,
        reviews: true,
        lifeAreas: true
      }
    },
    aiUsage: {
      date: last.dateKey,
      fakeProviderRequestsToday: 0,
      realProviderRequestsToday: 0,
      decisionRequestsToday: 0,
      estimatedTokensToday: 0,
      simulatedCostToday: 0,
      realCostToday: 0
    },
    aiRequestLogs: [],
    lifeScoreHistory,
    aiChatHistory: [],
    decisionHistory: [],
    actionPlans: [],
    planReviews: [],
    aiTriggerMeta: {},
    aiProactive: {
      enabled: true,
      morningBrief: true,
      weeklyDebrief: true,
      dailyCoach: true
    },
    subscription: { plan: "free" },
    focusModeEnabled: false,
    lastActiveDate: last.dateKey,
    stats: {
      dayScore: dailyHistory.at(-1)?.dayScore ?? 0,
      xp: tasks.reduce((total, task) => total + (task.completed ? task.xpValue : 0), 0),
      streak: habits.reduce((best, habit) => Math.max(best, habit.streak), 0)
    },
    missionOfTheDay: "Protect the routine and finish the top priority.",
    goalPulse: "Recovery curve stabilized into a repeatable routine.",
    updatedAt: isoForDate(last.dateKey, 20)
  };
}

export function generateRealisticUserData(days: number): NexusLocalState {
  return generateState(days, days);
}

export function generateRealisticUserDataThroughDay(days: number, endDay: number): NexusLocalState {
  return generateState(days, endDay);
}
