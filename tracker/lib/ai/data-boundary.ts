import { calculateLifeAreaScores } from "@/lib/life-areas/life-area-utils";
import {
  getActiveActionPlans,
  getPlanExecutionSummary
} from "@/lib/action-plan/action-plan-tracking";
import { calculateBurnoutRisk } from "@/lib/burnout/burnout-engine";
import { getWeekStart } from "@/lib/planning/week-utils";
import type { AIContext, AIReviewSummary } from "@/lib/ai/types/ai-types";
import type { AIConsentSettings, DailyReview, NexusLocalState } from "@/lib/types/nexus-types";

const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const LONG_NUMBER_PATTERN = /\b\d{6,}\b/g;
const SECRET_PATTERN = /\b(?:sk|pk|key|token|secret|api[_-]?key|bearer)[A-Z0-9_\-:=.]{6,}\b/gi;
const CONTROL_CHARS_EXCEPT_WHITESPACE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const ANGLE_BRACKETS = /[<>]/g;

function shortText(value: unknown, limit = 120): string {
  if (typeof value !== "string") {
    return "";
  }

  const cleaned = redactSensitiveText(value).replace(/\s+/g, " ").trim();
  return cleaned.length > limit ? `${cleaned.slice(0, limit).trim()}...` : cleaned;
}

export function redactSensitiveText(text: unknown): string {
  if (typeof text !== "string") {
    return "";
  }

  return text
    .replace(CONTROL_CHARS_EXCEPT_WHITESPACE, "")
    .replace(ANGLE_BRACKETS, "")
    .replace(EMAIL_PATTERN, "[redacted-email]")
    .replace(PHONE_PATTERN, "[redacted-phone]")
    .replace(LONG_NUMBER_PATTERN, "[redacted-number]")
    .replace(SECRET_PATTERN, "[redacted-secret]")
    .trim();
}

function latestReviewSummary(review: DailyReview | undefined): AIReviewSummary | undefined {
  if (!review) {
    return undefined;
  }

  const fragments = [
    shortText(review.wins, 48),
    shortText(review.challenges, 48),
    shortText(review.lesson, 48),
    shortText(review.tomorrowFocus, 48)
  ].filter(Boolean);

  return {
    date: review.date,
    mood: review.mood,
    energy: review.energy,
    summary: fragments.length ? fragments.join(" / ") : "No text summary available."
  };
}

export function buildSafeAIContext(state: NexusLocalState): AIContext {
  const activeTasks = state.tasks
    .filter((task) => !task.completed)
    .slice(0, 8)
    .map((task) => ({
      id: task.id,
      title: shortText(task.title, 80),
      status: "active",
      priority: task.priority,
      linkedTaskCount: task.goalId ? 1 : 0
    }));
  const activeHabits = state.habits
    .filter((habit) => habit.active !== false)
    .slice(0, 8)
    .map((habit) => ({
      id: habit.id,
      title: shortText(habit.title, 80),
      status: habit.completedToday ? "complete_today" : "incomplete_today",
      progress: habit.streak
    }));
  const activeGoals = state.goals
    .filter((goal) => !goal.completed)
    .slice(0, 8)
    .map((goal) => ({
      id: goal.id,
      title: shortText(goal.title, 80),
      status: "active",
      progress: goal.progress,
      lifeArea: goal.lifeArea,
      linkedTaskCount: state.tasks.filter((task) => task.goalId === goal.id).length
    }));
  const currentPlan = state.weeklyPlans.find((plan) => plan.weekStart === getWeekStart());
  const latestReview = [...state.dailyReviews].sort((a, b) =>
    b.date.localeCompare(a.date)
  )[0];
  const burnoutRisk = calculateBurnoutRisk(state);

  return {
    persona: state.profile.persona,
    mode: state.profile.mode,
    displayName: shortText(state.profile.displayName, 40) || undefined,
    lifeFocus: shortText(state.profile.lifeFocus, 120) || undefined,
    today: {
      dayScore: state.stats.dayScore,
      xp: state.stats.xp,
      streak: state.stats.streak
    },
    activeTasks,
    activeHabits,
    activeGoals,
    last7Days: state.dailyHistory.slice(-7).map((day) => ({
      date: day.date,
      dayScore: day.dayScore,
      tasksCompleted: day.tasksCompleted,
      totalTasks: day.totalTasks,
      habitsCompleted: day.habitsCompleted,
      totalHabits: day.totalHabits,
      mood: day.mood,
      energy: day.energy
    })),
    weeklyFocus: shortText(currentPlan?.focus, 120) || undefined,
    latestReview: latestReviewSummary(latestReview),
    lifeAreaScores: calculateLifeAreaScores({
      goals: state.goals,
      tasks: state.tasks,
      habits: state.habits,
      reviews: state.dailyReviews
    }).slice(0, 8).map((area) => ({
      lifeArea: area.lifeArea,
      score: area.score
    })),
    activePlanProgress: getActiveActionPlans(state).slice(0, 3).map((plan) => {
      const summary = getPlanExecutionSummary(plan, state);
      return {
        id: plan.id,
        title: shortText(plan.title, 80),
        successScore: summary.successScore,
        statusSuggestion: summary.statusSuggestion
      };
    }),
    burnoutRisk: {
      score: burnoutRisk.score,
      level: burnoutRisk.level,
      signals: burnoutRisk.signals.slice(0, 3)
    }
  };
}

export function buildConsentFilteredAIContext(
  state: NexusLocalState,
  consent: AIConsentSettings | undefined
): AIContext {
  const safeContext = buildSafeAIContext(state);
  const categories = consent?.allowedContextCategories;

  if (!categories || !Object.values(categories).some(Boolean)) {
    return {
      persona: safeContext.persona,
      mode: safeContext.mode,
      today: {
        dayScore: safeContext.today.dayScore,
        xp: 0,
        streak: 0
      },
      activeTasks: [],
      activeHabits: [],
      activeGoals: [],
      last7Days: [],
      lifeAreaScores: [],
      activePlanProgress: [],
      burnoutRisk: safeContext.burnoutRisk
    };
  }

  return {
    persona: safeContext.persona,
    mode: safeContext.mode,
    displayName: categories.profile ? safeContext.displayName : undefined,
    lifeFocus: categories.profile ? safeContext.lifeFocus : undefined,
    today: {
      dayScore: safeContext.today.dayScore,
      xp: categories.profile ? safeContext.today.xp : 0,
      streak: categories.habits ? safeContext.today.streak : 0
    },
    activeTasks: categories.tasks ? safeContext.activeTasks : [],
    activeHabits: categories.habits ? safeContext.activeHabits : [],
    activeGoals: categories.goals ? safeContext.activeGoals : [],
    last7Days: categories.history ? safeContext.last7Days : [],
    weeklyFocus: categories.goals ? safeContext.weeklyFocus : undefined,
    latestReview: categories.reviews ? safeContext.latestReview : undefined,
    lifeAreaScores: categories.lifeAreas ? safeContext.lifeAreaScores : [],
    activePlanProgress: categories.history ? safeContext.activePlanProgress : [],
    burnoutRisk: safeContext.burnoutRisk
  };
}

export function estimateContextTokens(context: AIContext): number {
  return Math.ceil(JSON.stringify(context).length / 4);
}

export function getContextPreview(context: AIContext): Array<{ label: string; value: string }> {
  return [
    { label: "Profile", value: `${context.persona} / ${context.mode}` },
    { label: "Today", value: `Score ${context.today.dayScore}, momentum ${context.today.xp}, rhythm ${context.today.streak}` },
    { label: "Tasks", value: `${context.activeTasks.length} active summaries` },
    { label: "Habits", value: `${context.activeHabits.length} active summaries` },
    { label: "Goals", value: `${context.activeGoals.length} active summaries` },
    { label: "History", value: `${context.last7Days.length} daily summaries` },
    { label: "Review", value: context.latestReview ? context.latestReview.summary : "Not included" },
    { label: "Life Areas", value: `${context.lifeAreaScores.length} score summaries` },
    { label: "Chat", value: `${context.recentChatMessages?.length ?? 0} recent messages` },
    { label: "Plans", value: `${context.activePlanProgress?.length ?? 0} active plan summaries` },
    { label: "Burnout", value: context.burnoutRisk ? `${context.burnoutRisk.level} (${context.burnoutRisk.score}/100)` : "Not included" }
  ];
}
