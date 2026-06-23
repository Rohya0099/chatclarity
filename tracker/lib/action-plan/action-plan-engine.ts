import { getTaskXpValue } from "@/lib/gamification/xp";
import { analyzePlanFeedback } from "@/lib/action-plan/plan-feedback-learning";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import {
  getCriticalHabit,
  getTopPriorityGoal,
  sortTasksByPriority
} from "@/lib/priority/priority-engine";
import { sanitizeMultilineUserText, sanitizeUserText } from "@/lib/security/sanitize";
import type { DecisionAnalysis } from "@/lib/decision/decision-engine";
import type {
  ActionPlanRecord,
  ActiveRecurrence,
  Habit,
  NexusLocalState,
  Task,
  TaskPriority,
  WeeklyPlan
} from "@/lib/types/nexus-types";

export type ActionPlanTaskDraft = {
  title: string;
  priority: TaskPriority;
  goalId?: string;
};

export type ActionPlanHabitDraft = {
  title: string;
  recurrence: ActiveRecurrence;
};

export type GeneratedActionPlan = {
  id: string;
  title: string;
  summary: string;
  decisionId?: string;
  decisionType?: string;
  feedbackHints: string[];
  tasks: ActionPlanTaskDraft[];
  habits: ActionPlanHabitDraft[];
  weeklyPlan: {
    focus: string;
    priorities: string[];
    notes: string;
  };
};

function createLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function cleanTitle(value: string, fallback: string, limit = 80): string {
  const cleaned = sanitizeUserText(value).replace(/\s+/g, " ").trim();
  return (cleaned || fallback).slice(0, limit).trim();
}

function uniqueByTitle<T extends { title: string }>(items: T[], limit: number): T[] {
  const seen = new Set<string>();
  const next: T[] = [];

  for (const item of items) {
    const key = item.title.toLowerCase();
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    next.push(item);
    if (next.length >= limit) {
      break;
    }
  }

  return next;
}

function defaultTaskForType(type: DecisionAnalysis["decisionType"]): ActionPlanTaskDraft {
  if (type === "career") return { title: "Complete one career outreach step", priority: "high" };
  if (type === "health") return { title: "Complete a 20 minute health action", priority: "high" };
  if (type === "learning") return { title: "Finish one focused study session", priority: "medium" };
  if (type === "productivity") return { title: "Complete the top priority task", priority: "high" };
  return { title: "Take one small reversible step", priority: "medium" };
}

function defaultHabitForType(type: DecisionAnalysis["decisionType"]): ActionPlanHabitDraft {
  if (type === "career") return { title: "Review career progress weekly", recurrence: "weekly" };
  if (type === "health") return { title: "Do one simple health check daily", recurrence: "daily" };
  if (type === "learning") return { title: "Study for 30 minutes daily", recurrence: "daily" };
  if (type === "productivity") return { title: "Plan top 3 tasks daily", recurrence: "daily" };
  return { title: "Review the decision weekly", recurrence: "weekly" };
}

export function generateActionPlan(
  decisionResult: DecisionAnalysis,
  state: NexusLocalState,
  decisionId?: string
): GeneratedActionPlan {
  const topGoal = getTopPriorityGoal(state);
  const criticalHabit = getCriticalHabit(state);
  const priorityTasks = sortTasksByPriority(
    state.tasks.filter((task) => !task.completed),
    state
  ).slice(0, 2);
  const priority = decisionResult.decisionType === "health" || decisionResult.decisionType === "career"
    ? "high"
    : "medium";
  const feedback = analyzePlanFeedback(state);

  const taskCandidates: ActionPlanTaskDraft[] = [
    ...decisionResult.nextSteps.map((step, index) => ({
      title: cleanTitle(step, `Decision step ${index + 1}`),
      priority: index === 0 ? priority : "medium" as TaskPriority,
      goalId: topGoal?.id
    })),
    ...priorityTasks.map((task) => ({
      title: cleanTitle(`Move forward: ${task.title}`, task.title),
      priority: task.priority,
      goalId: task.goalId
    })),
    defaultTaskForType(decisionResult.decisionType)
  ];

  const habitCandidates: ActionPlanHabitDraft[] = [
    defaultHabitForType(decisionResult.decisionType),
    criticalHabit
      ? {
          title: cleanTitle(`Protect: ${criticalHabit.title}`, criticalHabit.title),
          recurrence: criticalHabit.recurrence ?? "daily"
        }
      : defaultHabitForType("personal")
  ];

  if (decisionResult.decisionType === "health") {
    habitCandidates.push({ title: "Check energy each evening", recurrence: "daily" });
  }
  if (decisionResult.decisionType === "learning") {
    habitCandidates.push({ title: "Capture one lesson after study", recurrence: "daily" });
  }

  const tasks = uniqueByTitle(
    feedback.highPriorityBias
      ? taskCandidates.map((task, index) => index < 2 ? { ...task, priority: "high" as TaskPriority } : task)
      : taskCandidates,
    Math.min(5, feedback.recommendedTaskLimit)
  );
  const habits = uniqueByTitle(habitCandidates, Math.min(3, feedback.recommendedHabitLimit));
  const focus = cleanTitle(
    decisionResult.recommendation,
    `${decisionResult.decisionType} execution plan`,
    96
  );
  const priorities = uniqueByTitle(
    [
      ...tasks.slice(0, 3).map((task) => ({ title: task.title })),
      ...decisionResult.pros.slice(0, 1).map((pro) => ({ title: cleanTitle(pro, "Keep the upside visible") }))
    ],
    3
  ).map((item) => item.title);

  return {
    id: createLocalId("action-plan"),
    decisionId,
    decisionType: decisionResult.decisionType,
    feedbackHints: feedback.hints,
    title: cleanTitle(`Action Plan: ${decisionResult.decisionType}`, "Action Plan", 72),
    summary: sanitizeMultilineUserText(decisionResult.summary).slice(0, 240),
    tasks,
    habits,
    weeklyPlan: {
      focus,
      priorities,
      notes: sanitizeMultilineUserText(
        feedback.shortenWeeklyNotes
          ? `Generated from approved decision guidance. Keep this week simple and review blockers early.`
          : `Generated from approved decision guidance. ${decisionResult.reasoning}`
      ).slice(0, feedback.shortenWeeklyNotes ? 180 : 420)
    }
  };
}

function hasDuplicateTitle(items: Array<{ title: string }>, title: string): boolean {
  return items.some((item) => item.title.trim().toLowerCase() === title.trim().toLowerCase());
}

export function applyActionPlan(
  state: NexusLocalState,
  plan: GeneratedActionPlan
): NexusLocalState {
  const now = new Date().toISOString();
  const newTasks: Task[] = plan.tasks
    .filter((task) => !hasDuplicateTitle(state.tasks, task.title))
    .slice(0, 5)
    .map((task) => ({
      id: createLocalId("task"),
      title: cleanTitle(task.title, "Action task"),
      completed: false,
      priority: task.priority,
      personaCategory: state.profile.persona,
      xpValue: getTaskXpValue(task.priority),
      goalId: task.goalId && state.goals.some((goal) => goal.id === task.goalId)
        ? task.goalId
        : undefined,
      recurrence: "none",
      createdAt: now,
      completedAt: null
    }));
  const newHabits: Habit[] = plan.habits
    .filter((habit) => !hasDuplicateTitle(state.habits, habit.title))
    .slice(0, 3)
    .map((habit) => ({
      id: createLocalId("habit"),
      title: cleanTitle(habit.title, "Action habit"),
      completedToday: false,
      streak: 0,
      createdAt: now,
      lastCompletedAt: null,
      recurrence: habit.recurrence,
      active: true
    }));
  const weekStart = getWeekStart();
  const weekEnd = getWeekEnd();
  const existingWeeklyPlan = state.weeklyPlans.find((item) => item.weekStart === weekStart);
  const planPriorities = uniqueByTitle(
    plan.weeklyPlan.priorities.map((title) => ({ title: cleanTitle(title, "Weekly priority") })),
    3
  ).map((item) => item.title);
  const weeklyPlan: WeeklyPlan = existingWeeklyPlan
    ? {
        ...existingWeeklyPlan,
        focus: cleanTitle(plan.weeklyPlan.focus, existingWeeklyPlan.focus || "Action plan focus", 96),
        priorities: planPriorities,
        notes: sanitizeMultilineUserText(plan.weeklyPlan.notes).slice(0, 420),
        plannedTaskIds: Array.from(new Set([...existingWeeklyPlan.plannedTaskIds, ...newTasks.map((task) => task.id)])),
        plannedHabitIds: Array.from(new Set([...existingWeeklyPlan.plannedHabitIds, ...newHabits.map((habit) => habit.id)])),
        linkedGoalIds: Array.from(new Set([
          ...existingWeeklyPlan.linkedGoalIds,
          ...newTasks.map((task) => task.goalId).filter((id): id is string => Boolean(id))
        ])),
        updatedAt: now
      }
    : {
        id: createLocalId("weekly-plan"),
        weekStart,
        weekEnd,
        focus: cleanTitle(plan.weeklyPlan.focus, "Action plan focus", 96),
        priorities: planPriorities,
        notes: sanitizeMultilineUserText(plan.weeklyPlan.notes).slice(0, 420),
        plannedTaskIds: newTasks.map((task) => task.id),
        plannedHabitIds: newHabits.map((habit) => habit.id),
        linkedGoalIds: Array.from(new Set(newTasks.map((task) => task.goalId).filter((id): id is string => Boolean(id)))),
        createdAt: now,
        updatedAt: now
      };
  const actionPlanRecord: ActionPlanRecord = {
    id: plan.id,
    title: cleanTitle(plan.title, "Action Plan", 72),
    createdAt: now,
    appliedAt: now,
    decisionId: plan.decisionId,
    decisionType: plan.decisionType,
    status: "active",
    generatedTaskIds: newTasks.map((task) => task.id),
    generatedHabitIds: newHabits.map((habit) => habit.id),
    weeklyPlanId: weeklyPlan.id,
    targetWeekStart: weeklyPlan.weekStart,
    successScore: 0,
    completedTaskCount: 0,
    totalTaskCount: newTasks.length,
    completedHabitCount: 0,
    totalHabitCount: newHabits.length,
    lessons: []
  };

  return {
    ...state,
    tasks: [...newTasks, ...state.tasks],
    habits: [...newHabits, ...state.habits],
    weeklyPlans: existingWeeklyPlan
      ? state.weeklyPlans.map((item) => item.id === existingWeeklyPlan.id ? weeklyPlan : item)
      : [weeklyPlan, ...state.weeklyPlans],
    actionPlans: [actionPlanRecord, ...(state.actionPlans ?? [])].slice(0, 10),
    updatedAt: now
  };
}
