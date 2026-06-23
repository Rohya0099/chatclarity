import {
  createDefaultHabits,
  createDefaultTasks,
  getPersonaDefaults
} from "@/lib/personas/persona-defaults";
import { calculateCompletionStats } from "@/lib/gamification/score";
import { getStreakStatus } from "@/lib/gamification/streak";
import { getTaskXpValue, calculateTotalXp } from "@/lib/gamification/xp";
import {
  ensureDailyStateFresh,
  getTodayKey
} from "@/lib/history/daily-history";
import {
  clampGoalProgress,
  goalCategories,
  goalTimeframes,
  inferLifeAreaFromCategory,
  lifeAreas
} from "@/lib/goals/goal-utils";
import { generateRecurringTasksForState } from "@/lib/planning/recurring";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import {
  defaultDashboardCustomization
} from "@/lib/customization/default-customization";
import { normalizeDashboardCustomization } from "@/lib/customization/customization-storage";
import {
  sanitizeMultilineUserText,
  sanitizeUserText
} from "@/lib/security/sanitize";
import type {
  DailyHistory,
  DailyMission,
  DailyReview,
  Goal,
  GoalCategory,
  GoalProgressLog,
  GoalTimeframe,
  Habit,
  AIConsentSettings,
  AIRequestLog,
  AIUsage,
  ActionPlanRecord,
  AIChatHistoryMessage,
  AIProactiveSettings,
  DecisionHistoryRecord,
  LifeScoreHistoryRecord,
  LocalAIInsight,
  NexusLocalState,
  PlanReview,
  RecurringTaskTemplate,
  ReviewRating,
  SubscriptionState,
  Task,
  TaskRecurrence,
  TaskPriority,
  WeeklyPlan,
  UserProfile
} from "@/lib/types/nexus-types";

export const NEXUS_STORAGE_KEY = "nexus_local_state";
export const defaultAIConsent: AIConsentSettings = {
  realAIEnabled: false,
  allowedContextCategories: {
    profile: false,
    tasks: false,
    habits: false,
    goals: false,
    history: false,
    reviews: false,
    lifeAreas: false
  },
  providerMode: "mock"
};
export const defaultAIProactiveSettings: AIProactiveSettings = {
  enabled: false,
  morningBrief: true,
  weeklyDebrief: true,
  dailyCoach: true
};
export const defaultSubscription: SubscriptionState = {
  plan: "free"
};
const userPersonas: UserProfile["persona"][] = [
  "Student",
  "Job Seeker",
  "Business Owner",
  "Creator",
  "Parent",
  "Fitness Focused",
  "Spiritual Growth",
  "Retired / Elder",
  "Custom"
];

function isUserPersona(value: unknown): value is UserProfile["persona"] {
  return typeof value === "string" && userPersonas.includes(value as UserProfile["persona"]);
}

export function createInitialState(profile: UserProfile): NexusLocalState {
  const defaults = getPersonaDefaults(profile.persona);
  const now = new Date().toISOString();
  const tasks = createDefaultTasks(profile.persona);
  const habits = createDefaultHabits(profile.persona);
  const completion = calculateCompletionStats(tasks, habits);

  return {
    profile,
    tasks,
    habits,
    goals: [],
    goalProgressLogs: [],
    dailyMission: {
      id: `mission-${getTodayKey()}`,
      date: getTodayKey(),
      text: defaults.mission,
      createdAt: now,
      updatedAt: now
    },
    dailyReviews: [],
    weeklyPlans: [],
    customization: defaultDashboardCustomization,
    recurringTaskTemplates: [],
    dayStartCompletedForDate: null,
    dayEndCompletedForDate: null,
    tomorrowFocus: "",
    dailyHistory: [],
    aiInsights: [],
    localAIEnabled: false,
    aiConsent: defaultAIConsent,
    aiUsage: {
      date: getTodayKey(),
      fakeProviderRequestsToday: 0,
      realProviderRequestsToday: 0,
      decisionRequestsToday: 0,
      estimatedTokensToday: 0,
      simulatedCostToday: 0,
      realCostToday: 0
    },
    aiRequestLogs: [],
    lifeScoreHistory: [],
    aiChatHistory: [],
    decisionHistory: [],
    actionPlans: [],
    planReviews: [],
    aiTriggerMeta: {},
    aiProactive: defaultAIProactiveSettings,
    subscription: defaultSubscription,
    focusModeEnabled: false,
    lastActiveDate: getTodayKey(),
    stats: {
      dayScore: completion.dayScore,
      xp: calculateTotalXp(tasks, habits),
      streak: getStreakStatus([], completion.dayScore).streak
    },
    missionOfTheDay: defaults.mission,
    goalPulse: defaults.goalPulse,
    updatedAt: now
  };
}

function normalizeProfile(profile: UserProfile): UserProfile {
  const now = new Date().toISOString();

  return {
    persona: isUserPersona(profile.persona) ? profile.persona : "Custom",
    mode: profile.mode === "advanced" ? "advanced" : "simple",
    displayName: sanitizeUserText(profile.displayName),
    lifeFocus: sanitizeMultilineUserText(profile.lifeFocus),
    onboardingCompleted: Boolean(profile.onboardingCompleted),
    createdAt: typeof profile.createdAt === "string" ? profile.createdAt : now,
    updatedAt: typeof profile.updatedAt === "string" ? profile.updatedAt : now
  };
}

function isTaskPriority(value: unknown): value is TaskPriority {
  return value === "low" || value === "medium" || value === "high";
}

function isTaskRecurrence(value: unknown): value is TaskRecurrence {
  return value === "none" || value === "daily" || value === "weekly";
}

function normalizeTask(task: Partial<Task>, profile: UserProfile, index: number): Task {
  const priority = isTaskPriority(task.priority) ? task.priority : "medium";
  const createdAt = typeof task.createdAt === "string" ? task.createdAt : new Date().toISOString();
  const title = sanitizeUserText(task.title);

  return {
    id:
      typeof task.id === "string" && task.id.length > 0
        ? sanitizeUserText(task.id)
        : `task-${createdAt}-${index}`,
    title: title.length > 0 ? title : "Untitled task",
    completed: Boolean(task.completed),
    priority,
    personaCategory: isUserPersona(task.personaCategory)
      ? task.personaCategory
      : profile.persona,
    xpValue: typeof task.xpValue === "number" ? task.xpValue : getTaskXpValue(priority),
    goalId:
      typeof task.goalId === "string" && task.goalId.length > 0
        ? sanitizeUserText(task.goalId)
        : undefined,
    recurrence: isTaskRecurrence(task.recurrence) ? task.recurrence : "none",
    sourceRecurringId:
      typeof task.sourceRecurringId === "string" && task.sourceRecurringId.length > 0
        ? sanitizeUserText(task.sourceRecurringId)
        : undefined,
    createdAt,
    completedAt:
      typeof task.completedAt === "string"
        ? task.completedAt
        : Boolean(task.completed)
          ? createdAt
          : null
  };
}

function isGoalCategory(value: unknown): value is GoalCategory {
  return typeof value === "string" && goalCategories.includes(value as GoalCategory);
}

function isGoalTimeframe(value: unknown): value is GoalTimeframe {
  return typeof value === "string" && goalTimeframes.includes(value as GoalTimeframe);
}

function isReviewRating(value: unknown): value is ReviewRating {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function normalizeGoal(goal: Partial<Goal>, index: number): Goal {
  const now = new Date().toISOString();
  const createdAt = typeof goal.createdAt === "string" ? goal.createdAt : now;
  const title = sanitizeUserText(goal.title);
  const progress = clampGoalProgress(
    typeof goal.progress === "number" ? goal.progress : 0
  );

  return {
    id:
      typeof goal.id === "string" && goal.id.length > 0
        ? sanitizeUserText(goal.id)
        : `goal-${createdAt}-${index}`,
    title: title.length > 0 ? title : "Untitled goal",
    category: isGoalCategory(goal.category) ? goal.category : "custom",
    lifeArea:
      typeof goal.lifeArea === "string" && lifeAreas.includes(goal.lifeArea)
        ? goal.lifeArea
        : inferLifeAreaFromCategory(
            isGoalCategory(goal.category) ? goal.category : "custom"
          ),
    timeframe: isGoalTimeframe(goal.timeframe) ? goal.timeframe : "weekly",
    progress,
    completed: Boolean(goal.completed) || progress >= 100,
    createdAt,
    updatedAt: typeof goal.updatedAt === "string" ? goal.updatedAt : now
  };
}

function normalizeGoalProgressLog(
  log: Partial<GoalProgressLog>,
  index: number
): GoalProgressLog | null {
  if (
    typeof log.goalId !== "string" ||
    typeof log.goalTitle !== "string" ||
    typeof log.date !== "string"
  ) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id:
      typeof log.id === "string" && log.id.length > 0
        ? sanitizeUserText(log.id)
        : `goal-log-${log.goalId}-${log.date}-${index}`,
    goalId: sanitizeUserText(log.goalId),
    goalTitle: sanitizeUserText(log.goalTitle),
    previousProgress:
      typeof log.previousProgress === "number"
        ? clampGoalProgress(log.previousProgress)
        : 0,
    newProgress:
      typeof log.newProgress === "number"
        ? clampGoalProgress(log.newProgress)
        : 0,
    date: sanitizeUserText(log.date),
    createdAt: typeof log.createdAt === "string" ? log.createdAt : now
  };
}

function normalizeDailyMission(
  mission: Partial<DailyMission> | undefined,
  fallbackText: string
): DailyMission {
  const now = new Date().toISOString();
  const todayKey = getTodayKey();

  return {
    id:
      typeof mission?.id === "string" && mission.id.length > 0
        ? sanitizeUserText(mission.id)
        : `mission-${todayKey}`,
    date:
      typeof mission?.date === "string" && mission.date.length > 0
        ? sanitizeUserText(mission.date)
        : todayKey,
    text:
      typeof mission?.text === "string"
        ? sanitizeMultilineUserText(mission.text)
        : sanitizeMultilineUserText(fallbackText),
    createdAt:
      typeof mission?.createdAt === "string" ? mission.createdAt : now,
    updatedAt:
      typeof mission?.updatedAt === "string" ? mission.updatedAt : now
  };
}

function normalizeDailyReview(review: Partial<DailyReview>): DailyReview | null {
  if (typeof review.date !== "string" || review.date.length === 0) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    date: sanitizeUserText(review.date),
    wins: sanitizeMultilineUserText(review.wins),
    challenges: sanitizeMultilineUserText(review.challenges),
    mood: isReviewRating(review.mood) ? review.mood : 3,
    energy: isReviewRating(review.energy) ? review.energy : 3,
    lesson: sanitizeMultilineUserText(review.lesson),
    tomorrowFocus: sanitizeMultilineUserText(review.tomorrowFocus),
    createdAt: typeof review.createdAt === "string" ? review.createdAt : now,
    updatedAt: typeof review.updatedAt === "string" ? review.updatedAt : now
  };
}

function normalizeHabit(habit: Partial<Habit>, index: number): Habit {
  const createdAt =
    typeof habit.createdAt === "string" ? habit.createdAt : new Date().toISOString();
  const title = sanitizeUserText(habit.title);

  return {
    id:
      typeof habit.id === "string" && habit.id.length > 0
        ? sanitizeUserText(habit.id)
        : `habit-${createdAt}-${index}`,
    title: title.length > 0 ? title : "Untitled habit",
    completedToday: Boolean(habit.completedToday),
    streak: typeof habit.streak === "number" ? habit.streak : 0,
    createdAt,
    lastCompletedAt:
      typeof habit.lastCompletedAt === "string"
        ? habit.lastCompletedAt
        : Boolean(habit.completedToday)
          ? createdAt
          : null,
    recurrence: habit.recurrence === "weekly" ? "weekly" : "daily",
    active: typeof habit.active === "boolean" ? habit.active : true
  };
}

function normalizeRecurringTaskTemplate(
  template: Partial<RecurringTaskTemplate>,
  index: number
): RecurringTaskTemplate {
  const now = new Date().toISOString();
  const createdAt =
    typeof template.createdAt === "string" ? template.createdAt : now;
  const priority = isTaskPriority(template.priority) ? template.priority : "medium";
  const title = sanitizeUserText(template.title);

  return {
    id:
      typeof template.id === "string" && template.id.length > 0
        ? sanitizeUserText(template.id)
        : `recurring-task-${createdAt}-${index}`,
    title: title.length > 0 ? title : "Untitled recurring task",
    priority,
    personaCategory: isUserPersona(template.personaCategory)
      ? template.personaCategory
      : "custom",
    goalId:
      typeof template.goalId === "string" && template.goalId.length > 0
        ? sanitizeUserText(template.goalId)
        : undefined,
    recurrence: template.recurrence === "weekly" ? "weekly" : "daily",
    active: typeof template.active === "boolean" ? template.active : true,
    createdAt,
    updatedAt: typeof template.updatedAt === "string" ? template.updatedAt : now,
    lastGeneratedAt:
      typeof template.lastGeneratedAt === "string"
        ? template.lastGeneratedAt
        : undefined
  };
}

function normalizeWeeklyPlan(plan: Partial<WeeklyPlan>, index: number): WeeklyPlan {
  const now = new Date().toISOString();
  const weekStart =
    typeof plan.weekStart === "string" && plan.weekStart.length > 0
      ? sanitizeUserText(plan.weekStart)
      : getWeekStart();
  const weekEnd =
    typeof plan.weekEnd === "string" && plan.weekEnd.length > 0
      ? sanitizeUserText(plan.weekEnd)
      : getWeekEnd(weekStart);

  return {
    id:
      typeof plan.id === "string" && plan.id.length > 0
        ? sanitizeUserText(plan.id)
        : `weekly-plan-${weekStart}-${index}`,
    weekStart,
    weekEnd,
    focus: sanitizeMultilineUserText(plan.focus),
    priorities: Array.isArray(plan.priorities)
      ? plan.priorities
          .filter((priority): priority is string => typeof priority === "string")
          .map((priority) => sanitizeUserText(priority))
          .filter(Boolean)
          .slice(0, 3)
      : [],
    notes: sanitizeMultilineUserText(plan.notes),
    plannedTaskIds: Array.isArray(plan.plannedTaskIds)
      ? plan.plannedTaskIds.filter((id): id is string => typeof id === "string")
          .map((id) => sanitizeUserText(id))
          .filter(Boolean)
      : [],
    plannedHabitIds: Array.isArray(plan.plannedHabitIds)
      ? plan.plannedHabitIds.filter((id): id is string => typeof id === "string")
          .map((id) => sanitizeUserText(id))
          .filter(Boolean)
      : [],
    linkedGoalIds: Array.isArray(plan.linkedGoalIds)
      ? plan.linkedGoalIds.filter((id): id is string => typeof id === "string")
          .map((id) => sanitizeUserText(id))
          .filter(Boolean)
      : [],
    createdAt: typeof plan.createdAt === "string" ? plan.createdAt : now,
    updatedAt: typeof plan.updatedAt === "string" ? plan.updatedAt : now
  };
}

function normalizeDailyHistoryRecord(
  record: Partial<DailyHistory>,
  index: number
): DailyHistory | null {
  if (typeof record.date !== "string" || record.date.length === 0) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id:
      typeof record.id === "string" && record.id.length > 0
        ? sanitizeUserText(record.id)
        : `history-${record.date}-${index}`,
    date: sanitizeUserText(record.date),
    dayScore: typeof record.dayScore === "number" ? record.dayScore : 0,
    xpEarned: typeof record.xpEarned === "number" ? record.xpEarned : 0,
    tasksCompleted:
      typeof record.tasksCompleted === "number" ? record.tasksCompleted : 0,
    totalTasks: typeof record.totalTasks === "number" ? record.totalTasks : 0,
    habitsCompleted:
      typeof record.habitsCompleted === "number" ? record.habitsCompleted : 0,
    totalHabits: typeof record.totalHabits === "number" ? record.totalHabits : 0,
    completedTaskTitles: Array.isArray(record.completedTaskTitles)
      ? record.completedTaskTitles.filter(
          (title): title is string => typeof title === "string"
        ).map((title) => sanitizeUserText(title)).filter(Boolean)
      : [],
    completedHabitTitles: Array.isArray(record.completedHabitTitles)
      ? record.completedHabitTitles.filter(
          (title): title is string => typeof title === "string"
        ).map((title) => sanitizeUserText(title)).filter(Boolean)
      : [],
    missionText: sanitizeMultilineUserText(record.missionText),
    reviewCompleted: Boolean(record.reviewCompleted),
    mood: isReviewRating(record.mood) ? record.mood : null,
    energy: isReviewRating(record.energy) ? record.energy : null,
    activeGoalsCount:
      typeof record.activeGoalsCount === "number" ? record.activeGoalsCount : 0,
    completedGoalsCount:
      typeof record.completedGoalsCount === "number"
        ? record.completedGoalsCount
        : 0,
    goalAlignmentPercent:
      typeof record.goalAlignmentPercent === "number"
        ? clampGoalProgress(record.goalAlignmentPercent)
        : 0,
    persona: isUserPersona(record.persona) ? record.persona : "Custom",
    mode: record.mode === "advanced" ? "advanced" : "simple",
    createdAt: typeof record.createdAt === "string" ? record.createdAt : now,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : now
  };
}

function isAISafetyStatus(value: unknown): value is LocalAIInsight["safetyStatus"] {
  return value === "safe" || value === "needs_review" || value === "blocked";
}

function isAIInsightType(value: unknown): value is LocalAIInsight["type"] {
  return (
    value === "brief" ||
    value === "coach" ||
    value === "goal_gap" ||
    value === "habit" ||
    value === "weekly" ||
    value === "life_score" ||
    value === "decision" ||
    value === "chat"
  );
}

function normalizeAIInsight(
  insight: Partial<LocalAIInsight>,
  index: number
): LocalAIInsight | null {
  if (!isAIInsightType(insight.type)) {
    return null;
  }

  const now = new Date().toISOString();
  const title = sanitizeUserText(insight.title, "Local AI Insight");
  const message = sanitizeMultilineUserText(insight.message, "Local AI output unavailable.");

  return {
    id:
      typeof insight.id === "string" && insight.id.length > 0
        ? sanitizeUserText(insight.id)
        : `ai-insight-${now}-${index}`,
    type: insight.type,
    title: title || "Local AI Insight",
    message: message || "Local AI output unavailable.",
    recommendations: Array.isArray(insight.recommendations)
      ? insight.recommendations
          .filter((item): item is string => typeof item === "string")
          .map((item) => sanitizeMultilineUserText(item))
          .filter(Boolean)
          .slice(0, 5)
      : [],
    confidence:
      typeof insight.confidence === "number"
        ? Math.max(0, Math.min(1, insight.confidence))
        : 0,
    safetyStatus: isAISafetyStatus(insight.safetyStatus)
      ? insight.safetyStatus
      : "needs_review",
    read: Boolean(insight.read),
    dismissed: Boolean(insight.dismissed),
    createdAt: typeof insight.createdAt === "string" ? insight.createdAt : now,
    sourceAgent: sanitizeUserText(insight.sourceAgent, "local-ai-agent"),
    priority:
      insight.priority === "high" || insight.priority === "medium" || insight.priority === "low"
        ? insight.priority
        : undefined,
    priorityScore:
      typeof insight.priorityScore === "number"
        ? Math.max(0, Math.min(100, Math.round(insight.priorityScore)))
        : undefined,
    whyThisMatters: sanitizeMultilineUserText(insight.whyThisMatters)
  };
}

function normalizeAIConsent(consent: Partial<AIConsentSettings> | undefined): AIConsentSettings {
  return {
    realAIEnabled: Boolean(consent?.realAIEnabled),
    consentAcceptedAt:
      typeof consent?.consentAcceptedAt === "string"
        ? sanitizeUserText(consent.consentAcceptedAt)
        : undefined,
    allowedContextCategories: {
      profile: Boolean(consent?.allowedContextCategories?.profile),
      tasks: Boolean(consent?.allowedContextCategories?.tasks),
      habits: Boolean(consent?.allowedContextCategories?.habits),
      goals: Boolean(consent?.allowedContextCategories?.goals),
      history: Boolean(consent?.allowedContextCategories?.history),
      reviews: Boolean(consent?.allowedContextCategories?.reviews),
      lifeAreas: Boolean(consent?.allowedContextCategories?.lifeAreas)
    },
    providerMode:
      consent?.providerMode === "real-provider"
        ? "real-provider"
        : consent?.providerMode === "fake-provider"
          ? "fake-provider"
          : "mock"
  };
}

function normalizeAIUsage(usage: Partial<AIUsage> | undefined): AIUsage {
  return {
    date:
      typeof usage?.date === "string" && usage.date.length > 0
        ? sanitizeUserText(usage.date)
        : getTodayKey(),
    fakeProviderRequestsToday:
      typeof usage?.fakeProviderRequestsToday === "number"
        ? Math.max(0, usage.fakeProviderRequestsToday)
        : 0,
    realProviderRequestsToday:
      typeof usage?.realProviderRequestsToday === "number"
        ? Math.max(0, usage.realProviderRequestsToday)
        : 0,
    decisionRequestsToday:
      typeof usage?.decisionRequestsToday === "number"
        ? Math.max(0, usage.decisionRequestsToday)
        : 0,
    weeklyDebriefWeekKey:
      typeof usage?.weeklyDebriefWeekKey === "string"
        ? sanitizeUserText(usage.weeklyDebriefWeekKey)
        : undefined,
    estimatedTokensToday:
      typeof usage?.estimatedTokensToday === "number"
        ? Math.max(0, usage.estimatedTokensToday)
        : 0,
    simulatedCostToday:
      typeof usage?.simulatedCostToday === "number"
        ? Math.max(0, usage.simulatedCostToday)
        : 0,
    realCostToday:
      typeof usage?.realCostToday === "number"
        ? Math.max(0, usage.realCostToday)
        : 0
  };
}

function isAIActionType(value: unknown): value is AIRequestLog["actionType"] {
  return (
    value === "morning_brief" ||
    value === "daily_coach" ||
    value === "goal_gap" ||
    value === "habit_coach" ||
    value === "weekly_debrief" ||
    value === "life_score_explanation" ||
    value === "decision_support" ||
    value === "chat"
  );
}

function normalizeAIRequestLog(log: Partial<AIRequestLog>, index: number): AIRequestLog | null {
  if (!isAIActionType(log.actionType)) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id:
      typeof log.id === "string" && log.id.length > 0
        ? sanitizeUserText(log.id)
        : `ai-log-${now}-${index}`,
    requestId:
      typeof log.requestId === "string" && log.requestId.length > 0
        ? sanitizeUserText(log.requestId)
        : `ai-request-${now}-${index}`,
    actionType: log.actionType,
    provider:
      log.provider === "real-provider"
        ? "real-provider"
        : log.provider === "fake-provider"
          ? "fake-provider"
          : "mock-local",
    contextCategoriesUsed: Array.isArray(log.contextCategoriesUsed)
      ? log.contextCategoriesUsed
          .filter((item): item is string => typeof item === "string")
          .map((item) => sanitizeUserText(item))
          .filter(Boolean)
          .slice(0, 8)
      : [],
    estimatedTokens:
      typeof log.estimatedTokens === "number" ? Math.max(0, log.estimatedTokens) : 0,
    simulatedCost:
      typeof log.simulatedCost === "number" ? Math.max(0, log.simulatedCost) : 0,
    status:
      log.status === "approved" ||
      log.status === "cancelled" ||
      log.status === "blocked" ||
      log.status === "completed" ||
      log.status === "rate_limited"
        ? log.status
        : "blocked",
    createdAt: typeof log.createdAt === "string" ? log.createdAt : now
  };
}

function normalizeLifeScoreHistoryRecord(
  record: Partial<LifeScoreHistoryRecord>,
  index: number
): LifeScoreHistoryRecord | null {
  if (typeof record.date !== "string" || typeof record.score !== "number") {
    return null;
  }

  const now = new Date().toISOString();
  const breakdown =
    record.breakdown && typeof record.breakdown === "object" && !Array.isArray(record.breakdown)
      ? Object.entries(record.breakdown).reduce((next, [key, value]) => {
          if (typeof value === "number") {
            next[sanitizeUserText(key)] = Math.max(0, Math.round(value));
          }
          return next;
        }, {} as Record<string, number>)
      : {};
  const grade = sanitizeUserText(record.grade, "Starting");

  return {
    id:
      typeof record.id === "string" && record.id.length > 0
        ? sanitizeUserText(record.id)
        : `life-score-${record.date}-${index}`,
    date: sanitizeUserText(record.date),
    score: Math.max(0, Math.min(1000, Math.round(record.score))),
    grade: grade === "Offline" ? "Starting" : grade,
    breakdown,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : now
  };
}

function normalizeAIChatHistoryMessage(
  message: Partial<AIChatHistoryMessage>,
  index: number
): AIChatHistoryMessage | null {
  if (message.role !== "user" && message.role !== "assistant") {
    return null;
  }

  const text = sanitizeMultilineUserText(message.message);
  if (!text) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id:
      typeof message.id === "string" && message.id.length > 0
        ? sanitizeUserText(message.id)
        : `ai-chat-${now}-${index}`,
    role: message.role,
    message: text,
    createdAt: typeof message.createdAt === "string" ? message.createdAt : now
  };
}

function normalizeDecisionHistoryRecord(
  record: Partial<DecisionHistoryRecord>,
  index: number
): DecisionHistoryRecord | null {
  const question = sanitizeMultilineUserText(record.question).slice(0, 240);
  const summary = sanitizeMultilineUserText(record.summary).slice(0, 240);
  const recommendation = sanitizeMultilineUserText(record.recommendation).slice(0, 360);

  if (!question || !summary || !recommendation) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id:
      typeof record.id === "string" && record.id.length > 0
        ? sanitizeUserText(record.id)
        : `decision-${now}-${index}`,
    question,
    summary,
    recommendation,
    confidence:
      typeof record.confidence === "number"
        ? Math.max(0, Math.min(1, record.confidence))
        : 0,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : now
  };
}

function normalizeActionPlanRecord(
  record: Partial<ActionPlanRecord>,
  index: number
): ActionPlanRecord | null {
  const title = sanitizeUserText(record.title).slice(0, 72);
  if (!title) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id:
      typeof record.id === "string" && record.id.length > 0
        ? sanitizeUserText(record.id)
        : `action-plan-${now}-${index}`,
    title,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : now,
    appliedAt: typeof record.appliedAt === "string" ? record.appliedAt : undefined,
    decisionId:
      typeof record.decisionId === "string" && record.decisionId.length > 0
        ? sanitizeUserText(record.decisionId)
        : undefined,
    decisionType:
      typeof record.decisionType === "string" && record.decisionType.length > 0
        ? sanitizeUserText(record.decisionType)
        : undefined,
    status:
      record.status === "draft" ||
      record.status === "approved" ||
      record.status === "active" ||
      record.status === "completed" ||
      record.status === "abandoned"
        ? record.status
        : "approved",
    generatedTaskIds: Array.isArray(record.generatedTaskIds)
      ? record.generatedTaskIds
          .filter((item): item is string => typeof item === "string")
          .map((item) => sanitizeUserText(item))
          .filter(Boolean)
          .slice(0, 20)
      : [],
    generatedHabitIds: Array.isArray(record.generatedHabitIds)
      ? record.generatedHabitIds
          .filter((item): item is string => typeof item === "string")
          .map((item) => sanitizeUserText(item))
          .filter(Boolean)
          .slice(0, 20)
      : [],
    weeklyPlanId:
      typeof record.weeklyPlanId === "string" && record.weeklyPlanId.length > 0
        ? sanitizeUserText(record.weeklyPlanId)
        : undefined,
    targetWeekStart:
      typeof record.targetWeekStart === "string" && record.targetWeekStart.length > 0
        ? sanitizeUserText(record.targetWeekStart)
        : undefined,
    successScore:
      typeof record.successScore === "number"
        ? Math.max(0, Math.min(100, Math.round(record.successScore)))
        : undefined,
    completedTaskCount:
      typeof record.completedTaskCount === "number" ? Math.max(0, Math.round(record.completedTaskCount)) : undefined,
    totalTaskCount:
      typeof record.totalTaskCount === "number" ? Math.max(0, Math.round(record.totalTaskCount)) : undefined,
    completedHabitCount:
      typeof record.completedHabitCount === "number" ? Math.max(0, Math.round(record.completedHabitCount)) : undefined,
    totalHabitCount:
      typeof record.totalHabitCount === "number" ? Math.max(0, Math.round(record.totalHabitCount)) : undefined,
    reviewId:
      typeof record.reviewId === "string" && record.reviewId.length > 0
        ? sanitizeUserText(record.reviewId)
        : undefined,
    lessons: Array.isArray(record.lessons)
      ? record.lessons
          .filter((item): item is string => typeof item === "string")
          .map((item) => sanitizeMultilineUserText(item).slice(0, 180))
          .filter(Boolean)
          .slice(0, 6)
      : []
  };
}

function normalizePlanReview(
  review: Partial<PlanReview>,
  index: number
): PlanReview | null {
  const planId = sanitizeUserText(review.planId);
  const lesson = sanitizeMultilineUserText(review.lesson).slice(0, 360);
  if (!planId || !lesson) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id:
      typeof review.id === "string" && review.id.length > 0
        ? sanitizeUserText(review.id)
        : `plan-review-${now}-${index}`,
    planId,
    date:
      typeof review.date === "string" && review.date.length > 0
        ? sanitizeUserText(review.date)
        : getTodayKey(),
    result:
      review.result === "worked" ||
      review.result === "partially_worked" ||
      review.result === "did_not_work"
        ? review.result
        : "partially_worked",
    lesson,
    whatBlockedYou: sanitizeMultilineUserText(review.whatBlockedYou).slice(0, 240) || undefined,
    whatHelped: sanitizeMultilineUserText(review.whatHelped).slice(0, 240) || undefined,
    createdAt: typeof review.createdAt === "string" ? review.createdAt : now
  };
}

function normalizeAIProactive(
  proactive: Partial<AIProactiveSettings> | undefined
): AIProactiveSettings {
  return {
    enabled: Boolean(proactive?.enabled),
    morningBrief:
      typeof proactive?.morningBrief === "boolean"
        ? proactive.morningBrief
        : true,
    weeklyDebrief:
      typeof proactive?.weeklyDebrief === "boolean"
        ? proactive.weeklyDebrief
        : true,
    dailyCoach:
      typeof proactive?.dailyCoach === "boolean"
        ? proactive.dailyCoach
        : true
  };
}

function normalizeSubscription(
  subscription: Partial<SubscriptionState> | undefined
): SubscriptionState {
  return {
    plan: subscription?.plan === "pro" ? "pro" : "free",
    startedAt:
      typeof subscription?.startedAt === "string"
        ? sanitizeUserText(subscription.startedAt)
        : undefined,
    expiresAt:
      typeof subscription?.expiresAt === "string"
        ? sanitizeUserText(subscription.expiresAt)
        : undefined
  };
}

export function refreshNexusStats(state: NexusLocalState): NexusLocalState {
  const completion = calculateCompletionStats(state.tasks, state.habits);
  const streak = getStreakStatus(state.dailyHistory, completion.dayScore);

  return {
    ...state,
    stats: {
      dayScore: completion.dayScore,
      xp: calculateTotalXp(state.tasks, state.habits),
      streak: streak.streak
    }
  };
}

function normalizeNexusState(state: NexusLocalState): NexusLocalState {
  const profile = normalizeProfile(state.profile);
  const tasks = Array.isArray(state.tasks)
    ? state.tasks.map((task, index) => normalizeTask(task, profile, index))
    : [];
  const habits = Array.isArray(state.habits)
    ? state.habits.map((habit, index) => normalizeHabit(habit, index))
    : [];
  const goals = Array.isArray(state.goals)
    ? state.goals.map((goal, index) => normalizeGoal(goal, index))
    : [];
  const goalProgressLogs = Array.isArray(state.goalProgressLogs)
    ? state.goalProgressLogs
        .map((log, index) => normalizeGoalProgressLog(log, index))
        .filter((log): log is GoalProgressLog => Boolean(log))
    : [];
  const validGoalIds = new Set(goals.map((goal) => goal.id));
  const tasksWithSafeGoals = tasks.map((task) => ({
    ...task,
    goalId: task.goalId && validGoalIds.has(task.goalId) ? task.goalId : undefined
  }));
  const dailyMission = normalizeDailyMission(
    state.dailyMission,
    typeof state.missionOfTheDay === "string" ? state.missionOfTheDay : ""
  );
  const dailyReviews = Array.isArray(state.dailyReviews)
    ? state.dailyReviews
        .map((review) => normalizeDailyReview(review))
        .filter((review): review is DailyReview => Boolean(review))
    : [];
  const weeklyPlans = Array.isArray(state.weeklyPlans)
    ? state.weeklyPlans.map((plan, index) => normalizeWeeklyPlan(plan, index))
    : [];
  const recurringTaskTemplates = Array.isArray(state.recurringTaskTemplates)
    ? state.recurringTaskTemplates.map((template, index) =>
        normalizeRecurringTaskTemplate(template, index)
      )
    : [];
  const dailyHistory = Array.isArray(state.dailyHistory)
    ? state.dailyHistory
        .map((record, index) => normalizeDailyHistoryRecord(record, index))
        .filter((record): record is DailyHistory => Boolean(record))
    : [];
  const aiInsights = Array.isArray(state.aiInsights)
    ? state.aiInsights
        .map((insight, index) => normalizeAIInsight(insight, index))
        .filter((insight): insight is LocalAIInsight => Boolean(insight))
        .filter((insight) => insight.safetyStatus !== "blocked")
        .slice(0, 24)
    : [];
  const aiRequestLogs = Array.isArray(state.aiRequestLogs)
    ? state.aiRequestLogs
        .map((log, index) => normalizeAIRequestLog(log, index))
        .filter((log): log is AIRequestLog => Boolean(log))
        .slice(0, 50)
    : [];
  const lifeScoreHistory = Array.isArray(state.lifeScoreHistory)
    ? state.lifeScoreHistory
        .map((record, index) => normalizeLifeScoreHistoryRecord(record, index))
        .filter((record): record is LifeScoreHistoryRecord => Boolean(record))
        .slice(-90)
    : [];
  const aiChatHistory = Array.isArray(state.aiChatHistory)
    ? state.aiChatHistory
        .map((message, index) => normalizeAIChatHistoryMessage(message, index))
        .filter((message): message is AIChatHistoryMessage => Boolean(message))
        .slice(-50)
    : [];
  const decisionHistory = Array.isArray(state.decisionHistory)
    ? state.decisionHistory
        .map((record, index) => normalizeDecisionHistoryRecord(record, index))
        .filter((record): record is DecisionHistoryRecord => Boolean(record))
        .slice(0, 20)
    : [];
  const actionPlans = Array.isArray(state.actionPlans)
    ? state.actionPlans
        .map((record, index) => normalizeActionPlanRecord(record, index))
        .filter((record): record is ActionPlanRecord => Boolean(record))
        .slice(0, 10)
    : [];
  const planReviews = Array.isArray(state.planReviews)
    ? state.planReviews
        .map((review, index) => normalizePlanReview(review, index))
        .filter((review): review is PlanReview => Boolean(review))
        .slice(0, 50)
    : [];
  const lastActiveDate =
    typeof state.lastActiveDate === "string" && state.lastActiveDate.length > 0
      ? sanitizeUserText(state.lastActiveDate)
      : getTodayKey();

  const normalizedState = refreshNexusStats({
    profile,
    tasks: tasksWithSafeGoals,
    habits,
    goals,
    goalProgressLogs,
    dailyMission,
    dailyReviews,
    weeklyPlans,
    customization: normalizeDashboardCustomization(state.customization),
    recurringTaskTemplates: recurringTaskTemplates.map((template) => ({
      ...template,
      goalId:
        template.goalId && validGoalIds.has(template.goalId)
          ? template.goalId
          : undefined
    })),
    dayStartCompletedForDate:
      typeof state.dayStartCompletedForDate === "string"
        ? sanitizeUserText(state.dayStartCompletedForDate)
        : null,
    dayEndCompletedForDate:
      typeof state.dayEndCompletedForDate === "string"
        ? sanitizeUserText(state.dayEndCompletedForDate)
        : null,
    tomorrowFocus: sanitizeMultilineUserText(state.tomorrowFocus),
    dailyHistory,
    aiInsights,
    localAIEnabled: Boolean(state.localAIEnabled),
    aiConsent: normalizeAIConsent(state.aiConsent),
    aiUsage: normalizeAIUsage(state.aiUsage),
    aiRequestLogs,
    lifeScoreHistory,
    aiChatHistory,
    decisionHistory,
    actionPlans,
    planReviews,
    aiTriggerMeta: {
      lastMorningBrief:
        typeof state.aiTriggerMeta?.lastMorningBrief === "string"
          ? sanitizeUserText(state.aiTriggerMeta.lastMorningBrief)
          : undefined,
      lastDailyCoach:
        typeof state.aiTriggerMeta?.lastDailyCoach === "string"
          ? sanitizeUserText(state.aiTriggerMeta.lastDailyCoach)
          : undefined,
      lastWeeklyDebrief:
        typeof state.aiTriggerMeta?.lastWeeklyDebrief === "string"
          ? sanitizeUserText(state.aiTriggerMeta.lastWeeklyDebrief)
          : undefined
    },
    aiProactive: normalizeAIProactive(state.aiProactive),
    subscription: normalizeSubscription(state.subscription),
    focusModeEnabled: Boolean(state.focusModeEnabled),
    lastActiveDate,
    stats: {
      dayScore: 0,
      xp: 0,
      streak: 0
    },
    missionOfTheDay: sanitizeMultilineUserText(state.missionOfTheDay),
    goalPulse: sanitizeMultilineUserText(state.goalPulse),
    updatedAt:
      typeof state.updatedAt === "string"
        ? state.updatedAt
        : new Date().toISOString()
  });

  return refreshNexusStats(
    generateRecurringTasksForState(ensureDailyStateFresh(normalizedState))
  );
}

export function getNexusState(): NexusLocalState | null {
  if (typeof window === "undefined") {
    return null;
  }

  const rawState = window.localStorage.getItem(NEXUS_STORAGE_KEY);
  if (!rawState) {
    return null;
  }

  try {
    const parsedState = JSON.parse(rawState) as NexusLocalState;

    if (!parsedState?.profile?.onboardingCompleted) {
      return null;
    }

    const normalizedState = normalizeNexusState(parsedState);
    window.localStorage.setItem(
      NEXUS_STORAGE_KEY,
      JSON.stringify({
        ...normalizedState,
        updatedAt: new Date().toISOString()
      })
    );

    return normalizedState;
  } catch {
    window.localStorage.removeItem(NEXUS_STORAGE_KEY);
    return null;
  }
}

export function saveNexusState(state: NexusLocalState): void {
  if (typeof window === "undefined") {
    return;
  }

  const refreshedState = normalizeNexusState(state);

  window.localStorage.setItem(
    NEXUS_STORAGE_KEY,
    JSON.stringify({
      ...refreshedState,
      updatedAt: new Date().toISOString()
    })
  );
}

export function replaceNexusState(state: NexusLocalState): NexusLocalState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const normalizedState = normalizeNexusState(state);
    saveNexusState(normalizedState);
    return normalizedState;
  } catch {
    return null;
  }
}

export function getRawLocalData(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(NEXUS_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getLocalDataSize(): number {
  const raw = getRawLocalData();
  return raw ? new Blob([raw]).size : 0;
}

function mutateStoredState(
  mutator: (state: NexusLocalState) => NexusLocalState
): NexusLocalState | null {
  const state = getNexusState();
  if (!state) {
    return null;
  }

  const nextState = refreshNexusStats(mutator(state));
  saveNexusState(nextState);
  return nextState;
}

export function clearDailyHistory(): NexusLocalState | null {
  return mutateStoredState((state) => ({
    ...state,
    dailyHistory: []
  }));
}

export function clearReviews(): NexusLocalState | null {
  return mutateStoredState((state) => ({
    ...state,
    dailyReviews: []
  }));
}

export function clearGoalProgressLogs(): NexusLocalState | null {
  return mutateStoredState((state) => ({
    ...state,
    goalProgressLogs: []
  }));
}

export function resetTodayCompletions(): NexusLocalState | null {
  return mutateStoredState((state) => ({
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
    dayStartCompletedForDate: null,
    dayEndCompletedForDate: null
  }));
}

export function factoryResetNexus(): void {
  clearNexusState();
}

export function clearNexusState(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(NEXUS_STORAGE_KEY);
}
