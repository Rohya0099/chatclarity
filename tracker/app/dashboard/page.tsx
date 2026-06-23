"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AIDailyCoachPanel } from "@/components/ai/AIDailyCoachPanel";
import { AIInsightCard } from "@/components/ai/AIInsightCard";
import { AIMorningBriefPanel } from "@/components/ai/AIMorningBriefPanel";
import { GoalPanel } from "@/components/goals/GoalPanel";
import { CustomizePanel } from "@/components/customization/CustomizePanel";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { CustomizationTrigger } from "@/components/dashboard/CustomizationTrigger";
import { GoalVisualCard } from "@/components/dashboard/GoalVisualCard";
import { HabitVisualCard } from "@/components/dashboard/HabitVisualCard";
import { HeatmapCard } from "@/components/dashboard/HeatmapCard";
import { BurnoutCard } from "@/components/burnout/BurnoutCard";
import { FocusMode } from "@/components/focus/FocusMode";
import { FuturePreviewCard } from "@/components/future/FuturePreviewCard";
import { ProductivityStatCard } from "@/components/dashboard/ProductivityStatCard";
import { TaskProgressVisual } from "@/components/dashboard/TaskProgressVisual";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { HudHeader } from "@/components/hud/HudHeader";
import { HudPanel } from "@/components/hud/HudPanel";
import { StatCard } from "@/components/hud/StatCard";
import { ProgressTimeline } from "@/components/history/ProgressTimeline";
import { WeeklySummary } from "@/components/history/WeeklySummary";
import { HabitPanel } from "@/components/habits/HabitPanel";
import { LifeAreasPanel } from "@/components/life-areas/LifeAreasPanel";
import { LifeScoreCard } from "@/components/life-score/LifeScoreCard";
import { AppShell } from "@/components/layout/AppShell";
import { DailyMissionPanel } from "@/components/mission/DailyMissionPanel";
import { getRealAIUsageRemaining, isProUser } from "@/lib/subscription/subscription-gate";
import { WeeklyProgressPanel } from "@/components/planning/WeeklyProgressPanel";
import { TaskPanel } from "@/components/tasks/TaskPanel";
import { GoalMomentumPanel } from "@/components/analytics/GoalMomentumPanel";
import { FirstTimeGuide } from "@/components/ui/FirstTimeGuide";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getCurrentWeekArchive } from "@/lib/analytics/weekly-archive";
import {
  dismissAIInsight,
  getUnreadAIInsights,
  saveAIInsights
} from "@/lib/ai/ai-insight-storage";
import { runDailyAISet } from "@/lib/ai/orchestrator";
import { runAITrigger } from "@/lib/ai/triggers/ai-triggers";
import { defaultDashboardCustomization } from "@/lib/customization/default-customization";
import {
  getThemeClasses,
  visibleWidgetCount,
  withDashboardCustomization
} from "@/lib/customization/customization-storage";
import { calculateDashboardMetrics } from "@/lib/dashboard/dashboard-metrics";
import type { DashboardCustomization } from "@/lib/customization/customization-types";
import { calculateCompletionStats } from "@/lib/gamification/score";
import { getEvolutionStage, getMomentumMessage, getMomentumState } from "@/lib/gamification/momentum";
import { getStreakStatus } from "@/lib/gamification/streak";
import { getTaskXpValue } from "@/lib/gamification/xp";
import { calculateGoalAlignmentPercent, clampGoalProgress } from "@/lib/goals/goal-utils";
import { createGoalProgressLog } from "@/lib/goals/goal-history";
import { getTodayKey } from "@/lib/history/daily-history";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import { saveTodayLifeScore } from "@/lib/life-score/life-score-history";
import { getWeekStart } from "@/lib/planning/week-utils";
import {
  getActiveActionPlans,
  getPlanExecutionSummary
} from "@/lib/action-plan/action-plan-tracking";
import {
  calculateGoalPriority,
  calculateHabitPriority,
  calculateTaskPriority,
  getCriticalHabit,
  getMostNeglectedGoal,
  getPriorityLevel,
  getTopPriorityGoal,
  sortTasksByPriority
} from "@/lib/priority/priority-engine";
import {
  clearNexusState,
  getNexusState,
  refreshNexusStats,
  saveNexusState
} from "@/lib/storage/local-storage";
import { toast } from "@/lib/ui/toast";
import type {
  Goal,
  GoalCategory,
  GoalTimeframe,
  Habit,
  NexusLocalState,
  RecurringTaskTemplate,
  Task,
  TaskRecurrence,
  TaskPriority
} from "@/lib/types/nexus-types";

function createLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function DashboardPage() {
  const router = useRouter();
  const [state, setState] = useState<NexusLocalState | null>(null);
  const [showCustomize, setShowCustomize] = useState(false);
  const [showAICoaching, setShowAICoaching] = useState(false);

  useEffect(() => {
    const storedState = getNexusState();

    if (!storedState?.profile.onboardingCompleted) {
      router.replace("/onboarding");
      return;
    }

    const scoredState = saveTodayLifeScore(storedState);
    const coachedState = runAITrigger(scoredState, "onDashboardLoad");
    setState(coachedState);
    saveNexusState(coachedState);
  }, [router]);

  if (!state) {
    return (
      <AppShell compact>
        <PageSkeleton />
      </AppShell>
    );
  }

  const currentState = state;
  const isAdvanced = currentState.profile.mode === "advanced";
  const isSimple = currentState.profile.mode === "simple";
  const completionStats = calculateCompletionStats(
    currentState.tasks,
    currentState.habits
  );
  const streakStatus = getStreakStatus(
    currentState.dailyHistory,
    completionStats.dayScore
  );
  const goalAlignmentPercent = calculateGoalAlignmentPercent(currentState.tasks);
  const todayKey = getTodayKey();
  const todayReview = currentState.dailyReviews.find(
    (review) => review.date === todayKey
  );
  const currentWeekPlan = currentState.weeklyPlans.find(
    (plan) => plan.weekStart === getWeekStart()
  );
  const dayStartDone = currentState.dayStartCompletedForDate === todayKey;
  const dayEndDone = currentState.dayEndCompletedForDate === todayKey;
  const currentWeekArchive = getCurrentWeekArchive(currentState);
  const customization = currentState.customization;
  const dashboardMetrics = calculateDashboardMetrics(currentState);
  const compactCards = customization.compactMode || isAdvanced;
  const widgetCount = visibleWidgetCount(customization);
  const focusTasks = sortTasksByPriority(
    currentState.tasks.filter((task) => !task.completed),
    currentState
  ).slice(0, 3);
  const topGoal = getTopPriorityGoal(currentState);
  const neglectedGoal = getMostNeglectedGoal(currentState);
  const criticalHabit = getCriticalHabit(currentState);
  const activeActionPlans = getActiveActionPlans(currentState);
  const planSummaries = activeActionPlans.map((plan) => getPlanExecutionSummary(plan, currentState));
  const bestPlanScore = planSummaries.length
    ? Math.max(...planSummaries.map((summary) => summary.successScore))
    : 0;
  const currentPlanSummary = planSummaries[0];
  const focusModeEnabled = Boolean(currentState.focusModeEnabled);
  const proUser = isProUser(currentState);
  const realAIRemaining = getRealAIUsageRemaining(currentState);
  const onboardingGoalCount = currentState.goals.some((goal) => goal.id.startsWith("goal-")) ? 1 : 0;
  const onboardingHabitCount = onboardingGoalCount ? 1 : 0;
  const userCreatedTaskCount = currentState.tasks.filter((task) => task.id.startsWith("task-")).length;
  const userCreatedHabitCount = currentState.habits.filter((habit) => habit.id.startsWith("habit-")).length;
  const hasUserData =
    userCreatedTaskCount > 0 ||
    userCreatedHabitCount > onboardingHabitCount ||
    currentState.goals.length > onboardingGoalCount ||
    currentState.tasks.some((task) => task.completed) ||
    currentState.habits.some((habit) => habit.completedToday) ||
    currentState.dailyReviews.length > 0 ||
    currentState.dayStartCompletedForDate !== null ||
    currentState.dayEndCompletedForDate !== null;
  const showStarterDashboard = !hasUserData;
  const showLegacyDashboardSections = false;

  function commitState(nextState: NexusLocalState) {
    const refreshedState = refreshNexusStats(nextState);
    setState(refreshedState);
    saveNexusState(refreshedState);
  }

  function handleSaveMission(text: string) {
    const now = new Date().toISOString();

    commitState({
      ...currentState,
      dailyMission: {
        ...currentState.dailyMission,
        date: todayKey,
        text,
        updatedAt: now
      },
      missionOfTheDay: text
    });
    toast("Mission saved");
  }

  function handleClearMission() {
    const now = new Date().toISOString();

    commitState({
      ...currentState,
      dailyMission: {
        ...currentState.dailyMission,
        date: todayKey,
        text: "",
        updatedAt: now
      },
      missionOfTheDay: ""
    });
    toast("Mission cleared", "info");
  }

  function handleAddTask(
    title: string,
    priority: TaskPriority,
    goalId?: string,
    recurrence: TaskRecurrence = "none"
  ) {
    const now = new Date().toISOString();
    const isFirstUserTask = userCreatedTaskCount === 0;
    const recurringTemplate: RecurringTaskTemplate | null =
      recurrence === "daily" || recurrence === "weekly"
        ? {
            id: createLocalId("recurring-task"),
            title,
            priority,
            personaCategory: currentState.profile.persona,
            goalId,
            recurrence,
            active: true,
            createdAt: now,
            updatedAt: now,
            lastGeneratedAt: recurrence === "daily" ? todayKey : getWeekStart()
          }
        : null;
    const task: Task = {
      id: createLocalId("task"),
      title,
      completed: false,
      priority,
      personaCategory: currentState.profile.persona,
      xpValue: getTaskXpValue(priority),
      goalId,
      recurrence,
      sourceRecurringId: recurringTemplate?.id,
      createdAt: now,
      completedAt: null
    };

    commitState({
      ...currentState,
      tasks: [task, ...currentState.tasks],
      recurringTaskTemplates: recurringTemplate
        ? [recurringTemplate, ...currentState.recurringTaskTemplates]
        : currentState.recurringTaskTemplates
    });
    toast(isFirstUserTask ? "Great start. You're building your system." : recurrence === "none" ? "Task added" : "Recurring task added");
  }

  function handleToggleTask(id: string) {
    const now = new Date().toISOString();
    const targetTask = currentState.tasks.find((task) => task.id === id);
    const willComplete = targetTask ? !targetTask.completed : false;

    commitState({
      ...currentState,
      tasks: currentState.tasks.map((task) => {
        if (task.id !== id) {
          return task;
        }

        const completed = !task.completed;
        return {
          ...task,
          completed,
          completedAt: completed ? now : null
        };
      })
    });
    toast(willComplete ? "Momentum added. Keep the rhythm." : "Task updated", willComplete ? "success" : "info");
  }

  function handleDeleteTask(id: string) {
    commitState({
      ...currentState,
      tasks: currentState.tasks.filter((task) => task.id !== id)
    });
    toast("Task deleted", "info");
  }

  function handleUpdateTaskTitle(id: string, title: string) {
    const sourceRecurringId = currentState.tasks.find((task) => task.id === id)?.sourceRecurringId;
    commitState({
      ...currentState,
      tasks: currentState.tasks.map((task) =>
        task.id === id ? { ...task, title } : task
      ),
      recurringTaskTemplates: currentState.recurringTaskTemplates.map((template) =>
        sourceRecurringId && template.id === sourceRecurringId
          ? { ...template, title, updatedAt: new Date().toISOString() }
          : template
      )
    });
    toast("Task updated");
  }

  function handleAddHabit(title: string) {
    const now = new Date().toISOString();
    const isFirstUserHabit = userCreatedHabitCount <= onboardingHabitCount;
    const habit: Habit = {
      id: createLocalId("habit"),
      title,
      completedToday: false,
      streak: 0,
      createdAt: now,
      lastCompletedAt: null,
      recurrence: "daily",
      active: true
    };

    commitState({
      ...currentState,
      habits: [habit, ...currentState.habits]
    });
    toast(isFirstUserHabit ? "Great start. You're building your system." : "Habit added");
  }

  function handleToggleHabit(id: string) {
    const now = new Date().toISOString();
    const targetHabit = currentState.habits.find((habit) => habit.id === id);
    const willComplete = targetHabit ? !targetHabit.completedToday : false;

    commitState({
      ...currentState,
      habits: currentState.habits.map((habit) => {
        if (habit.id !== id) {
          return habit;
        }

        const completedToday = !habit.completedToday;
        return {
          ...habit,
          completedToday,
          streak: completedToday ? Math.max(habit.streak, 1) : 0,
          lastCompletedAt: completedToday ? now : null
        };
      })
    });
    toast(willComplete ? "Consistency recorded. Quietly building." : "Habit updated", willComplete ? "success" : "info");
  }

  function handleDeleteHabit(id: string) {
    commitState({
      ...currentState,
      habits: currentState.habits.filter((habit) => habit.id !== id)
    });
    toast("Habit deleted", "info");
  }

  function handleUpdateHabitTitle(id: string, title: string) {
    commitState({
      ...currentState,
      habits: currentState.habits.map((habit) =>
        habit.id === id ? { ...habit, title } : habit
      )
    });
    toast("Habit updated");
  }

  function handleToggleHabitActive(id: string) {
    commitState({
      ...currentState,
      habits: currentState.habits.map((habit) =>
        habit.id === id ? { ...habit, active: habit.active === false } : habit
      )
    });
    toast("Habit status changed");
  }

  function handleAddGoal(
    title: string,
    category: GoalCategory,
    timeframe: GoalTimeframe
  ) {
    const now = new Date().toISOString();
    const goal: Goal = {
      id: createLocalId("goal"),
      title,
      category,
      lifeArea:
        category === "career"
          ? "Career"
          : category === "health"
            ? "Health"
            : category === "learning"
              ? "Learning"
              : category === "spiritual"
                ? "Spiritual"
                : category === "family"
                  ? "Family"
                  : category === "personal"
                    ? "Discipline"
                    : "Custom",
      timeframe,
      progress: 0,
      completed: false,
      createdAt: now,
      updatedAt: now
    };

    commitState({
      ...currentState,
      goals: [goal, ...currentState.goals]
    });
    toast("Goal created");
  }

  function handleUpdateGoal(goal: Goal) {
    const progress = clampGoalProgress(goal.progress);
    const previousGoal = currentState.goals.find((item) => item.id === goal.id);
    const progressLog = previousGoal
      ? createGoalProgressLog(previousGoal, previousGoal.progress, progress)
      : null;

    commitState({
      ...currentState,
      goalProgressLogs: progressLog
        ? [progressLog, ...currentState.goalProgressLogs]
        : currentState.goalProgressLogs,
      goals: currentState.goals.map((item) =>
        item.id === goal.id
          ? {
              ...goal,
              progress,
              completed: goal.completed || progress >= 100,
              updatedAt: new Date().toISOString()
            }
          : item
      )
    });
    toast("Goal updated");
  }

  function handleToggleGoal(id: string) {
    const targetGoal = currentState.goals.find((goal) => goal.id === id);
    const nextProgress = targetGoal && !targetGoal.completed
      ? 100
      : targetGoal
        ? Math.min(targetGoal.progress, 99)
        : 0;
    const progressLog = targetGoal
      ? createGoalProgressLog(targetGoal, targetGoal.progress, nextProgress)
      : null;

    commitState({
      ...currentState,
      goalProgressLogs: progressLog
        ? [progressLog, ...currentState.goalProgressLogs]
        : currentState.goalProgressLogs,
      goals: currentState.goals.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              completed: !goal.completed,
              progress: !goal.completed ? 100 : Math.min(goal.progress, 99),
              updatedAt: new Date().toISOString()
            }
          : goal
      )
    });
    toast("Goal status changed");
  }

  function handleDeleteGoal(id: string) {
    commitState({
      ...currentState,
      goals: currentState.goals.filter((goal) => goal.id !== id),
      tasks: currentState.tasks.map((task) =>
        task.goalId === id ? { ...task, goalId: undefined } : task
      ),
      recurringTaskTemplates: currentState.recurringTaskTemplates.map((template) =>
        template.goalId === id ? { ...template, goalId: undefined } : template
      )
    });
    toast("Goal deleted", "info");
  }

  function handleSaveCustomization(customizationDraft: DashboardCustomization) {
    commitState(withDashboardCustomization(currentState, customizationDraft));
    toast("Dashboard customization saved");
  }

  function handleResetCustomization() {
    commitState(withDashboardCustomization(currentState, defaultDashboardCustomization));
    toast("Dashboard layout reset", "info");
  }

  function handleGenerateAIInsights() {
    commitState(saveAIInsights(currentState, runDailyAISet(currentState)));
    toast("Local AI insights generated");
  }

  function handleDismissAIInsight(id: string) {
    commitState(dismissAIInsight(currentState, id));
    toast("Insight dismissed", "info");
  }

  function handleEnableLocalAI() {
    commitState({
      ...currentState,
      localAIEnabled: true,
      updatedAt: new Date().toISOString()
    });
    toast("Local AI Preview enabled");
  }

  function handleRefreshLifeScore() {
    commitState(runAITrigger(saveTodayLifeScore(currentState), "onLifeScoreUpdate"));
    toast("NEXUS Life Score refreshed");
  }

  function handleToggleFocusMode() {
    commitState({
      ...currentState,
      focusModeEnabled: !focusModeEnabled,
      updatedAt: new Date().toISOString()
    });
    toast(!focusModeEnabled ? "Focus Mode on" : "Focus Mode off", "info");
  }

  const topAIInsights = getUnreadAIInsights(currentState)
    .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0))
    .slice(0, 5);
  const lifeScore = calculateNexusLifeScore(currentState);
  const lifeScoreHelper = lifeScore.score < 400
    ? "You're building momentum."
    : "You're on track.";
  const momentumState = getMomentumState(lifeScore.score);
  const evolutionStage = getEvolutionStage(lifeScore.score);
  const momentumMessage = getMomentumMessage(momentumState);

  return (
    <AppShell>
      <FirstTimeGuide />
      <div className={`nexus-dashboard ${getThemeClasses(customization)} -m-3 min-h-screen space-y-6 rounded-[1.25rem] p-3 sm:-m-5 sm:p-5 lg:-m-5 lg:p-6`}>
        <header className="flex flex-col gap-3 px-1 py-1 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              {isAdvanced ? "Personal OS" : "NEXUS"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-100 md:text-3xl">
              Welcome, {currentState.profile.displayName?.trim() || currentState.profile.persona}
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-400">
              {currentState.profile.lifeFocus?.trim() ||
                "Focus on what matters today. NEXUS will keep the rest organized."}
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Small daily actions create long-term change.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/onboarding" className="hud-button-compact inline-flex items-center justify-center text-center">
              Onboarding
            </Link>
            {!showStarterDashboard ? (
              <>
            <FocusMode enabled={focusModeEnabled} onToggle={handleToggleFocusMode} />
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-200">
              {currentState.profile.mode === "advanced" ? "Advanced HUD" : "Simple Mode"}
            </span>
            <span className={`rounded-full border px-3 py-1.5 text-xs font-black uppercase tracking-[0.12em] ${proUser ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-200" : "border-white/10 bg-white/[0.05] text-slate-300"}`}>
              {proUser ? "Pro" : "Free"} · {realAIRemaining} AI left
            </span>
            {!focusModeEnabled ? (
              <CustomizationTrigger onClick={() => setShowCustomize((open) => !open)} />
            ) : null}
              </>
            ) : null}
          </div>
        </header>

        {showCustomize && !focusModeEnabled && !showStarterDashboard ? (
          <CustomizePanel
            customization={customization}
            onSave={handleSaveCustomization}
            onReset={handleResetCustomization}
            simpleMode={isSimple}
          />
        ) : null}

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
          <TodayFocusCard
            tasks={focusTasks}
            state={currentState}
            momentumState={momentumState}
            evolutionStage={evolutionStage}
            momentumMessage={momentumMessage}
            onToggleTask={handleToggleTask}
            onAddTask={() => document.querySelector<HTMLInputElement>("[data-task-quick-add]")?.focus()}
          />
          <section className="rounded-xl border border-slate-500/15 bg-[#111827]/95 p-5 shadow-[0_18px_42px_rgba(0,0,0,0.28)] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/25">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Life Score</p>
                <p className="mt-3 text-4xl font-semibold text-slate-100">{lifeScore.score}</p>
                <p className="text-sm font-medium text-slate-500">/1000</p>
              </div>
              <div className="min-w-24 rounded-lg border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-2 text-center">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-slate-400">Stage</p>
                <p className="mt-1 text-sm font-bold text-cyan-100">{lifeScore.grade}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">{lifeScoreHelper}</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Your score improves with consistency and completed actions.
            </p>
            <div className="mt-4 flex gap-2">
              <Link href="/life-score" className="hud-button-compact inline-flex items-center justify-center text-center">
                Details
              </Link>
              <button type="button" onClick={handleRefreshLifeScore} className="hud-button-compact text-slate-200">
                Refresh
              </button>
            </div>
          </section>
        </section>

        {showStarterDashboard ? (
          <>
            <p className="rounded-lg border border-cyan-300/15 bg-cyan-300/[0.05] px-4 py-3 text-sm font-semibold text-cyan-100">
              Start with one task and one habit today.
            </p>
            <section id="task-section" className={`grid gap-4 ${isAdvanced ? "lg:grid-cols-2" : ""}`}>
              <TaskPanel
                tasks={currentState.tasks}
                goals={currentState.goals}
                state={currentState}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onUpdateTaskTitle={handleUpdateTaskTitle}
                simpleMode={isSimple}
                advanced={isAdvanced}
              />

              <HabitPanel
                habits={currentState.habits}
                onAddHabit={handleAddHabit}
                onToggleHabit={handleToggleHabit}
                onDeleteHabit={handleDeleteHabit}
                onToggleHabitActive={handleToggleHabitActive}
                onUpdateHabitTitle={handleUpdateHabitTitle}
                simpleMode={isSimple}
                advanced={isAdvanced}
              />
            </section>
          </>
        ) : null}

        {showLegacyDashboardSections && !showStarterDashboard ? (
        <section id="mission-editor">
          <DailyMissionPanel
            mission={currentState.dailyMission}
            onSaveMission={handleSaveMission}
            onClearMission={handleClearMission}
            simpleMode={isSimple || focusModeEnabled}
            advanced={isAdvanced && !focusModeEnabled}
          />
        </section>
        ) : null}

        {showLegacyDashboardSections && !showStarterDashboard ? (
        <HudPanel title="Focus Engine" kicker="Today">
          <div className="grid gap-3 lg:grid-cols-3">
            <FocusTaskBlock
              focusTasks={focusTasks}
              state={currentState}
              onAddFirstTask={() => document.getElementById("task-section")?.scrollIntoView({ behavior: "smooth" })}
            />
            <FocusGoalBlock
              topGoal={topGoal}
              neglectedGoal={neglectedGoal}
              state={currentState}
            />
            <FocusHabitBlock criticalHabit={criticalHabit} state={currentState} />
          </div>
        </HudPanel>
        ) : null}

        {!showStarterDashboard ? currentState.localAIEnabled ? (
          <HudPanel title="AI Coaching" kicker="Local Coach">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-6 text-slate-300">
                Local coaching from your current tasks, habits, goals, and plans.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowAICoaching((open) => !open)}
                  className="hud-button-compact text-slate-200"
                >
                  {showAICoaching || focusModeEnabled ? "Collapse" : "Expand"}
                </button>
                <button
                  type="button"
                  onClick={handleGenerateAIInsights}
                  className="hud-button-compact text-slate-200"
                >
                  Generate
                </button>
              </div>
            </div>
            {showAICoaching || focusModeEnabled ? (
              <div className={`mt-3 grid gap-3 ${isAdvanced && !focusModeEnabled ? "xl:grid-cols-[1fr_1fr_1.1fr]" : "lg:grid-cols-2"}`}>
                <AIMorningBriefPanel state={currentState} advanced={isAdvanced && !focusModeEnabled} />
                <AIDailyCoachPanel state={currentState} advanced={isAdvanced && !focusModeEnabled} />
                {!focusModeEnabled ? (
                  <div className="grid gap-2">
                    {topAIInsights.map((insight) => (
                      <AIInsightCard
                        key={insight.id}
                        insight={insight}
                        advanced={isAdvanced}
                        compact={false}
                        onDismiss={handleDismissAIInsight}
                      />
                    ))}
                    {topAIInsights.length === 0 ? (
                      <p className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3 text-sm text-slate-300">
                        No unread local AI insights yet.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </HudPanel>
        ) : (
          <HudPanel title="AI Coaching" kicker="Optional">
            <p className="text-sm leading-6 text-slate-300">
              Enable Local AI Preview to see mock rule-based briefs. No data leaves this browser.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={handleEnableLocalAI} className="hud-button px-5">
                Enable Local AI
              </button>
              <Link href="/decision" className="hud-button-compact inline-flex items-center justify-center text-center">
                Try Decision Tool
              </Link>
            </div>
          </HudPanel>
        ) : null}

        {showLegacyDashboardSections && !showStarterDashboard ? <BurnoutCard state={currentState} compact={focusModeEnabled} /> : null}

        {!showStarterDashboard ? (
          <section className={`grid gap-4 ${isAdvanced ? "lg:grid-cols-2" : ""}`}>
            <HabitPanel
              habits={currentState.habits}
              onAddHabit={handleAddHabit}
              onToggleHabit={handleToggleHabit}
              onDeleteHabit={handleDeleteHabit}
              onToggleHabitActive={handleToggleHabitActive}
              onUpdateHabitTitle={handleUpdateHabitTitle}
              simpleMode={isSimple}
              advanced={isAdvanced}
            />
            <GoalPanel
              goals={currentState.goals}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
              onToggleGoal={handleToggleGoal}
              simpleMode={isSimple}
              advanced={isAdvanced}
            />
          </section>
        ) : null}

        {!showStarterDashboard ? <FuturePreviewCard state={currentState} /> : null}

        {!showStarterDashboard ? (
          <section className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title="Progress"
              subtitle="Last 7 Days"
              values={dashboardMetrics.chartScores}
              compact={false}
            />
            <WidgetCard title="Consistency" subtitle="Analytics" compact={false}>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-2xl font-semibold text-slate-100">{completionStats.completedTasks}</p>
                  <p className="mt-1 text-xs text-slate-400">tasks done</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold text-slate-100">{completionStats.completedHabits}</p>
                  <p className="mt-1 text-xs text-slate-400">habits done</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold text-slate-100">{streakStatus.streak}</p>
                  <p className="mt-1 text-xs text-slate-400">rhythm</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-400">Focus on consistency. Small repeats compound fastest.</p>
            </WidgetCard>
          </section>
        ) : null}

        {focusModeEnabled || showStarterDashboard || !showLegacyDashboardSections ? null : (
          <>

        {!dayStartDone ? (
          <HudPanel
            title={isSimple ? "Start today's mission" : "Morning Activation Protocol"}
            kicker="Day Start"
          >
            <p className="text-slate-300">
              Review your mission, top tasks, active habits, and weekly focus before execution.
            </p>
            <Link
              href="/day-start"
              className="hud-button mt-3 inline-flex items-center justify-center px-5"
            >
              {isSimple ? "Start My Day" : "Start Today's Mission"}
            </Link>
          </HudPanel>
        ) : null}

        {widgetCount === 0 ? (
          <WidgetCard title="No widgets selected" subtitle="Customize">
            <p className="text-sm text-slate-300">
              No widgets selected. Open Customize Dashboard to enable widgets.
            </p>
          </WidgetCard>
        ) : (
          <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-12">
            {customization.widgets.dayScore ? (
              <div className="xl:col-span-2">
                <ProductivityStatCard
                  title="Day Score"
                  subtitle="Today"
                  icon="S"
                  value={`${currentState.stats.dayScore}%`}
                  helper={streakStatus.message}
                  progress={currentState.stats.dayScore}
                  compact={compactCards}
                />
              </div>
            ) : null}
            {customization.widgets.tasks ? (
              <div className="xl:col-span-2">
                <ProductivityStatCard
                  title="Tasks Completed"
                  subtitle="Execution"
                  icon="T"
                  value={`${completionStats.completedTasks}/${completionStats.totalTasks}`}
                  helper={`${Math.round(completionStats.taskCompletionPercent * 100)}% complete`}
                  progress={Math.round(completionStats.taskCompletionPercent * 100)}
                  compact={compactCards}
                />
              </div>
            ) : null}
            {customization.widgets.analytics ? (
              <div className="xl:col-span-2">
                <ProductivityStatCard
                  title="Focus Time"
                  subtitle="Placeholder"
                  icon="F"
                  value="0h"
                  helper="Manual timer arrives later"
                  progress={0}
                  compact={compactCards}
                />
              </div>
            ) : null}
            {customization.widgets.streak ? (
              <div className="xl:col-span-2">
                <ProductivityStatCard
                  title="Current Rhythm"
                  subtitle="Consistency"
                  icon="C"
                  value={streakStatus.streak}
                  helper={streakStatus.status}
                  progress={streakStatus.status === "active" ? 100 : streakStatus.status === "at-risk" ? 55 : 10}
                  compact={compactCards}
                />
              </div>
            ) : null}
            {customization.widgets.xp ? (
              <div className="xl:col-span-2">
                <ProductivityStatCard
                  title={`Momentum ${dashboardMetrics.xpLevel}`}
                  subtitle="Evolution"
                  icon="X"
                  value={currentState.stats.xp}
                  helper={`${dashboardMetrics.xpIntoLevel}/250 momentum to next stage`}
                  progress={dashboardMetrics.xpLevelPercent}
                  compact={compactCards}
                />
              </div>
            ) : null}
            {customization.widgets.goals ? (
              <div className="xl:col-span-2">
                <ProductivityStatCard
                  title="Goal Pulse"
                  subtitle="Alignment"
                  icon="G"
                  value={`${goalAlignmentPercent}%`}
                  helper={`${currentState.tasks.filter((task) => task.goalId).length}/${currentState.tasks.length} tasks linked`}
                  progress={goalAlignmentPercent}
                  compact={compactCards}
                />
              </div>
            ) : null}

            {customization.widgets.mission ? (
              <div className="xl:col-span-4">
                <WidgetCard title="Mission of the Day" subtitle="Priority" icon="M" compact={compactCards}>
                  <p className="line-clamp-3 min-h-12 text-sm font-semibold leading-6 text-white">
                    {currentState.dailyMission.text || "No mission saved yet."}
                  </p>
                  <button
                    type="button"
                    onClick={() => document.getElementById("mission-editor")?.scrollIntoView({ behavior: "smooth" })}
                    className="hud-button-compact mt-3"
                  >
                    Edit Mission
                  </button>
                </WidgetCard>
              </div>
            ) : null}
            {customization.widgets.tasks ? (
              <div className="xl:col-span-4">
                <WidgetCard title="Task Progress" subtitle="Completion" icon="P" compact={compactCards}>
                  <TaskProgressVisual
                    percent={Math.round(completionStats.taskCompletionPercent * 100)}
                    completed={completionStats.completedTasks}
                    total={completionStats.totalTasks}
                  />
                </WidgetCard>
              </div>
            ) : null}
            {customization.widgets.analytics ? (
              <div className="xl:col-span-4">
                <ChartCard
                  title="Productivity Overview"
                  subtitle="Last 7 Days"
                  values={dashboardMetrics.chartScores}
                  compact={compactCards}
                />
              </div>
            ) : null}
            {customization.widgets.habits ? (
              <div className="xl:col-span-4">
                <HabitVisualCard habits={currentState.habits} compact={compactCards} />
              </div>
            ) : null}
            {customization.widgets.goals ? (
              <div className="xl:col-span-4">
                <GoalVisualCard goals={currentState.goals} compact={compactCards} />
              </div>
            ) : null}
            {customization.widgets.heatmap ? (
              <div className="xl:col-span-4">
                <HeatmapCard history={currentState.dailyHistory} compact={compactCards} />
              </div>
            ) : null}
            {customization.widgets.lifeAreas ? (
              <div className="xl:col-span-6">
                <WidgetCard title={isAdvanced ? "Life Systems Matrix" : "Life Balance"} subtitle="Areas" icon="L" compact={compactCards}>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {dashboardMetrics.lifeAreaScores.slice(0, isSimple ? 4 : 8).map((area) => (
                      <div key={area.lifeArea}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="font-semibold text-slate-200">{area.lifeArea}</span>
                          <span className="text-[color:var(--nexus-accent)]">{area.score}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10">
                          <div
                            className="h-1.5 rounded-full bg-[linear-gradient(90deg,var(--nexus-accent),var(--nexus-secondary))]"
                            style={{ width: `${area.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </WidgetCard>
              </div>
            ) : null}
            {customization.widgets.weeklySummary ? (
              <div className="xl:col-span-6">
                <WidgetCard title={isAdvanced ? "Weekly Performance Matrix" : "This Week"} subtitle="Summary" icon="W" compact={compactCards}>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <p className="text-xl font-black text-white">{currentWeekArchive.averageScore}%</p>
                      <p className="text-xs text-slate-400">avg score</p>
                    </div>
                    <div>
                      <p className="text-xl font-black text-white">{currentWeekArchive.totalXp}</p>
                      <p className="text-xs text-slate-400">momentum</p>
                    </div>
                    <div>
                      <p className="text-xl font-black text-white">{currentWeekArchive.totalTasksCompleted}</p>
                      <p className="text-xs text-slate-400">tasks</p>
                    </div>
                  </div>
                </WidgetCard>
              </div>
            ) : null}
          </section>
        )}

        <section className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <Link href="/life-score" className="hud-button-compact inline-flex items-center justify-center text-center">
            Life Score
          </Link>
          <Link href="/ai-chat" className="hud-button-compact inline-flex items-center justify-center text-center">
            Ask NEXUS
          </Link>
          <Link href="/planning" className="hud-button-compact inline-flex items-center justify-center text-center">
            {isSimple ? "Plan Week" : "Strategy"}
          </Link>
          <Link href="/day-start" className="hud-button-compact inline-flex items-center justify-center text-center">
            {dayStartDone ? "Day Started" : isSimple ? "Start My Day" : "Morning"}
          </Link>
          <Link href="/day-end" className="hud-button-compact inline-flex items-center justify-center text-center">
            {dayEndDone ? "Day Ended" : isSimple ? "End My Day" : "Shutdown"}
          </Link>
          <Link href="/analytics" className="hud-button-compact inline-flex items-center justify-center text-center">
            {isSimple ? "Progress" : "Analytics"}
          </Link>
          <Link href="/archive" className="hud-button-compact inline-flex items-center justify-center text-center">
            Archive
          </Link>
          <Link href="/settings" className="hud-button-compact inline-flex items-center justify-center text-center">
            {isSimple ? "Settings" : "Config"}
          </Link>
          <Link href="/decision" className="hud-button-compact inline-flex items-center justify-center text-center">
            Decision
          </Link>
        </section>

        <FuturePreviewCard state={currentState} />

        <HudPanel title={isSimple ? "Your plans" : "Execution Feedback Loop"} kicker="Plan Execution">
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-2xl font-black text-white">{activeActionPlans.length}</p>
                <p className="text-xs text-slate-400">active plans</p>
              </div>
              <div>
                <p className="text-2xl font-black text-nexus-cyan">{bestPlanScore}%</p>
                <p className="text-xs text-slate-400">best score</p>
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  {currentPlanSummary ? `${currentPlanSummary.successScore}% current` : "No active plan"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {currentPlanSummary?.message ?? "Approve a decision plan to start feedback tracking."}
                </p>
              </div>
            </div>
            <Link href="/plan-review" className="hud-button inline-flex items-center justify-center px-5">
              Review Plans
            </Link>
          </div>
        </HudPanel>

        <HudPanel title="💡 Ask NEXUS" kicker="Decision Engine">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm leading-6 text-slate-300">
                Get local, structured guidance for questions like “Should I focus on fitness?” or
                “Should I change my routine?”
              </p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-cyan-100">
                Your data stays private. Fake provider only.
              </p>
            </div>
            <Link href="/decision" className="hud-button inline-flex items-center justify-center px-5">
              Ask Decision
            </Link>
          </div>
        </HudPanel>

        <section className={`grid gap-3 ${isAdvanced ? "lg:grid-cols-2" : ""}`}>
          <TaskPanel
            tasks={currentState.tasks}
            goals={currentState.goals}
            state={currentState}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onUpdateTaskTitle={handleUpdateTaskTitle}
            simpleMode={isSimple}
            advanced={isAdvanced}
          />

          <HabitPanel
            habits={currentState.habits}
            onAddHabit={handleAddHabit}
            onToggleHabit={handleToggleHabit}
            onDeleteHabit={handleDeleteHabit}
            onToggleHabitActive={handleToggleHabitActive}
            onUpdateHabitTitle={handleUpdateHabitTitle}
            simpleMode={isSimple}
            advanced={isAdvanced}
          />
        </section>

        <section
          id="mission-editor"
          className={`grid gap-3 ${isAdvanced ? "xl:grid-cols-[0.9fr_1fr_1fr]" : "lg:grid-cols-2"}`}
        >
          <DailyMissionPanel
            mission={currentState.dailyMission}
            onSaveMission={handleSaveMission}
            onClearMission={handleClearMission}
            simpleMode={isSimple}
            advanced={isAdvanced}
          />
          <HudPanel
            title={isSimple ? "Weekly Focus" : "Weekly Strategy Focus"}
            kicker="Planning"
          >
            <p className="text-lg font-bold leading-7 text-white">
              {currentWeekPlan?.focus || "No weekly focus planned yet."}
            </p>
            {currentWeekPlan?.priorities.length ? (
              <div className="mt-3 grid gap-2">
                {currentWeekPlan.priorities.map((priority, index) => (
                  <p key={`${priority}-${index}`} className="text-sm text-slate-300">
                    {index + 1}. {priority}
                  </p>
                ))}
              </div>
            ) : null}
          </HudPanel>
          {isAdvanced ? (
            <WeeklyProgressPanel state={currentState} advanced={isAdvanced} />
          ) : (
            <HudPanel title="This Week" kicker="Archive">
              <p className="text-2xl font-bold text-nexus-cyan">
                {currentWeekArchive.averageScore}%
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {currentWeekArchive.totalTasksCompleted} tasks completed
              </p>
            </HudPanel>
          )}
        </section>

        <section className={`grid gap-3 ${isAdvanced ? "xl:grid-cols-[1.2fr_0.8fr]" : ""}`}>
          <LifeAreasPanel state={currentState} advanced={isAdvanced} />
          {isAdvanced ? (
            <GoalMomentumPanel state={currentState} advanced />
          ) : null}
        </section>

        <HudPanel
          title={isSimple ? "Recurring Items" : "Recurring Systems Online"}
          kicker="Automation"
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-cyan-300/15 p-4">
              <p className="text-2xl font-bold text-nexus-cyan">
                {currentState.recurringTaskTemplates.filter((item) => item.active).length}
              </p>
              <p className="text-sm text-slate-400">active recurring tasks</p>
            </div>
            <div className="rounded-lg border border-cyan-300/15 p-4">
              <p className="text-2xl font-bold text-nexus-success">
                {currentState.habits.filter((habit) => habit.active !== false).length}
              </p>
              <p className="text-sm text-slate-400">active habits</p>
            </div>
            <Link
              href="/planning"
              className="rounded-lg border border-cyan-300/25 p-4 text-center font-bold text-white transition hover:border-nexus-cyan hover:bg-cyan-300/10"
            >
              Manage Systems
            </Link>
          </div>
        </HudPanel>

        <section className={`grid gap-3 ${isAdvanced ? "xl:grid-cols-[1fr_0.8fr]" : ""}`}>
          <GoalPanel
            goals={currentState.goals}
            onAddGoal={handleAddGoal}
            onUpdateGoal={handleUpdateGoal}
            onDeleteGoal={handleDeleteGoal}
            onToggleGoal={handleToggleGoal}
            simpleMode={isSimple}
            advanced={isAdvanced}
          />
          <HudPanel title="Daily Review" kicker="Reflection">
            <p className="text-xl font-bold text-white">
              {todayReview ? "Review completed" : "Complete daily review"}
            </p>
            <p className="mt-2 text-slate-400">
              Capture wins, challenges, mood, energy, and tomorrow&apos;s focus.
            </p>
            <Link
              href="/review"
              className="hud-button mt-3 inline-flex items-center justify-center px-5"
            >
              {todayReview ? "Edit Review" : "Daily Review"}
            </Link>
          </HudPanel>
        </section>

        <section className={`grid gap-3 ${isAdvanced ? "xl:grid-cols-[1fr_1.1fr]" : ""}`}>
          <WeeklySummary state={currentState} advanced={isAdvanced} />
          <ProgressTimeline state={currentState} simpleMode={isSimple} />
        </section>

        {isAdvanced ? (
          <section className="grid gap-3 lg:grid-cols-3">
            <HudPanel title="Focus Matrix" kicker="Advanced">
              <p className="text-slate-300">Priority, energy, and time blocks will live here.</p>
            </HudPanel>
            <HudPanel title="Discipline Loop" kicker="Advanced">
              <p className="text-slate-300">Habit consistency and missed-day recovery will live here.</p>
            </HudPanel>
            <HudPanel title="Learning Feed" kicker="Advanced">
              <p className="text-slate-300">Personal learning signals will live here.</p>
            </HudPanel>
          </section>
        ) : null}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              clearNexusState();
              router.push("/onboarding-v2");
            }}
            className="rounded-lg border border-red-400/30 px-4 py-3 text-sm font-bold text-red-200 transition hover:border-nexus-danger hover:bg-red-400/10"
          >
            Reset Onboarding
          </button>
        </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

function FocusTaskBlock({
  focusTasks,
  state,
  onAddFirstTask
}: {
  focusTasks: Task[];
  state: NexusLocalState;
  onAddFirstTask: () => void;
}) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
        Top 3 Tasks
      </p>
      <div className="mt-2 grid gap-2">
        {focusTasks.length ? (
          focusTasks.map((task) => {
            const score = calculateTaskPriority(task, state);
            return (
              <p key={task.id} className="flex items-center justify-between gap-3 text-sm text-slate-200">
                <span className="truncate">{task.title}</span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-300">
                  {getPriorityLevel(score)}
                </span>
              </p>
            );
          })
        ) : (
          <div className="text-sm leading-6 text-slate-300">
            <p>No tasks yet. Add one clear task to give NEXUS a target.</p>
            <button type="button" onClick={onAddFirstTask} className="hud-button-compact mt-2">
              Add First Task
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function TodayFocusCard({
  tasks,
  state,
  momentumState,
  evolutionStage,
  momentumMessage,
  onToggleTask,
  onAddTask
}: {
  tasks: Task[];
  state: NexusLocalState;
  momentumState: string;
  evolutionStage: string;
  momentumMessage: string;
  onToggleTask: (id: string) => void;
  onAddTask: () => void;
}) {
  return (
    <section className="rounded-xl border border-cyan-300/20 bg-[#111827]/95 p-5 shadow-[0_22px_54px_rgba(0,0,0,0.34)] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/35 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-100/80">
            Today&apos;s Focus
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-100 md:text-3xl">
            Top 3 tasks
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Start with one task. Keep the system light and moving.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-1 text-xs font-semibold text-cyan-100">
              Momentum: {momentumState}
            </span>
            <span className="rounded-full border border-slate-500/15 bg-[#0F172A] px-3 py-1 text-xs font-semibold text-slate-300">
              Evolution: {evolutionStage}
            </span>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            {momentumMessage}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddTask}
          className="hud-button-compact inline-flex items-center justify-center self-start px-4"
        >
          + Add Task
        </button>
      </div>

      <div className="mt-6 grid gap-3">
        {tasks.length ? (
          tasks.map((task) => {
            const score = calculateTaskPriority(task, state);
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => onToggleTask(task.id)}
                className="group flex min-h-14 items-center gap-3 rounded-lg border border-slate-500/15 bg-[#0F172A]/80 px-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/30 hover:bg-[#111827]"
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded border border-cyan-300/35 transition duration-200 group-hover:bg-cyan-300/10" />
                <span className="min-w-0 flex-1 truncate text-base font-medium text-slate-100">
                  {task.title}
                </span>
                <span className="shrink-0 rounded-full border border-slate-500/15 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  {getPriorityLevel(score)}
                </span>
              </button>
            );
          })
        ) : (
          <div className="rounded-lg border border-slate-500/15 bg-[#0F172A]/70 p-4">
            <p className="text-base font-semibold text-slate-100">Start with one task</p>
            <p className="mt-1 text-sm leading-6 text-slate-400">
              Add one clear action for today. NEXUS will organize the rest around it.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function FocusGoalBlock({
  topGoal,
  neglectedGoal,
  state
}: {
  topGoal: Goal | null;
  neglectedGoal: Goal | null;
  state: NexusLocalState;
}) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
        Priority Goal
      </p>
      {topGoal ? (
        <div className="mt-2 text-sm text-slate-200">
          <p className="font-bold text-white">{topGoal.title}</p>
          <p className="mt-1 text-slate-400">
            {getPriorityLevel(calculateGoalPriority(topGoal, state))} / {topGoal.progress}% progress
          </p>
          {neglectedGoal && neglectedGoal.id !== topGoal.id ? (
            <p className="mt-2 text-xs text-amber-100">Neglected: {neglectedGoal.title}</p>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-sm leading-6 text-slate-400">
          No active goal yet. Start with one outcome for this week.
        </p>
      )}
    </div>
  );
}

function FocusHabitBlock({
  criticalHabit,
  state
}: {
  criticalHabit: Habit | null;
  state: NexusLocalState;
}) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
        Critical Habit
      </p>
      {criticalHabit ? (
        <div className="mt-2 text-sm text-slate-200">
          <p className="font-bold text-white">{criticalHabit.title}</p>
          <p className="mt-1 text-slate-400">
            {getPriorityLevel(calculateHabitPriority(criticalHabit, state))} / rhythm {criticalHabit.streak}
          </p>
        </div>
      ) : (
        <p className="mt-2 text-sm leading-6 text-slate-400">
          No habit yet. Start with one small daily rhythm.
        </p>
      )}
    </div>
  );
}

