# NEXUS Project Source Export
Generated: 2026-05-20T12:43:16.3172465+05:30
Root: C:\Users\Dell\Desktop\ai_attract\tracker

# Full Folder And File Tree
Full literal tree including dependency/build folders is in:
- `docs/FULL_PROJECT_TREE.txt`
Generated with `tree /F /A`; no folders were skipped in that tree file.

# package.json
## package.json
```json
{
  "name": "nexus-life-os",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "lint": "next lint",
    "check": "next lint && tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:storage": "vitest run tests/storage tests/backup",
    "test:growth": "vitest run tests/history tests/planning tests/gamification tests/goals tests/life-areas tests/analytics"
  },
  "dependencies": {
    "next": "14.2.35",
    "react": "18.3.1",
    "react-dom": "18.3.1"
  },
  "devDependencies": {
    "@types/node": "^22.15.21",
    "@types/react": "^18.3.23",
    "@types/react-dom": "^18.3.7",
    "autoprefixer": "^10.4.21",
    "eslint": "^8.57.1",
    "eslint-config-next": "14.2.35",
    "jsdom": "^29.1.1",
    "postcss": "^8.5.6",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.8.3",
    "vitest": "^4.1.6"
  }
}

```

# App Files Requested
## app/page.tsx
```tsx
"use client";

import { useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getNexusState } from "@/lib/storage/local-storage";

export default function HomePage() {
  useEffect(() => {
    const state = getNexusState();
    const destination = state?.profile.onboardingCompleted
      ? "/dashboard"
      : "/onboarding";

    window.location.replace(destination);
  }, []);

  return (
    <AppShell compact>
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="hud-panel rounded-lg p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
            NEXUS
          </p>
          <p className="mt-3 text-lg text-slate-300">Starting local system...</p>
        </div>
      </div>
    </AppShell>
  );
}

```

## app/dashboard/page.tsx
```tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoalPanel } from "@/components/goals/GoalPanel";
import { CustomizePanel } from "@/components/customization/CustomizePanel";
import { ChartCard } from "@/components/dashboard/ChartCard";
import { CustomizationTrigger } from "@/components/dashboard/CustomizationTrigger";
import { GoalVisualCard } from "@/components/dashboard/GoalVisualCard";
import { HabitVisualCard } from "@/components/dashboard/HabitVisualCard";
import { HeatmapCard } from "@/components/dashboard/HeatmapCard";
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
import { AppShell } from "@/components/layout/AppShell";
import { DailyMissionPanel } from "@/components/mission/DailyMissionPanel";
import { WeeklyProgressPanel } from "@/components/planning/WeeklyProgressPanel";
import { TaskPanel } from "@/components/tasks/TaskPanel";
import { GoalMomentumPanel } from "@/components/analytics/GoalMomentumPanel";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getCurrentWeekArchive } from "@/lib/analytics/weekly-archive";
import { defaultDashboardCustomization } from "@/lib/customization/default-customization";
import {
  getThemeClasses,
  visibleWidgetCount,
  withDashboardCustomization
} from "@/lib/customization/customization-storage";
import { calculateDashboardMetrics } from "@/lib/dashboard/dashboard-metrics";
import type { DashboardCustomization } from "@/lib/customization/customization-types";
import { calculateCompletionStats } from "@/lib/gamification/score";
import { getStreakStatus } from "@/lib/gamification/streak";
import { getTaskXpValue } from "@/lib/gamification/xp";
import { calculateGoalAlignmentPercent, clampGoalProgress } from "@/lib/goals/goal-utils";
import { createGoalProgressLog } from "@/lib/goals/goal-history";
import { getTodayKey } from "@/lib/history/daily-history";
import { getWeekStart } from "@/lib/planning/week-utils";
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

  useEffect(() => {
    const storedState = getNexusState();

    if (!storedState?.profile.onboardingCompleted) {
      router.replace("/onboarding");
      return;
    }

    setState(storedState);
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
    toast(recurrence === "none" ? "Task added" : "Recurring task added");
  }

  function handleToggleTask(id: string) {
    const now = new Date().toISOString();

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
    toast("Task updated");
  }

  function handleDeleteTask(id: string) {
    commitState({
      ...currentState,
      tasks: currentState.tasks.filter((task) => task.id !== id)
    });
    toast("Task deleted", "info");
  }

  function handleAddHabit(title: string) {
    const now = new Date().toISOString();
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
    toast("Habit added");
  }

  function handleToggleHabit(id: string) {
    const now = new Date().toISOString();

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
    toast("Habit updated");
  }

  function handleDeleteHabit(id: string) {
    commitState({
      ...currentState,
      habits: currentState.habits.filter((habit) => habit.id !== id)
    });
    toast("Habit deleted", "info");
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

  return (
    <AppShell>
      <div className={`nexus-dashboard ${getThemeClasses(customization)} -m-3 min-h-screen space-y-4 rounded-[1.5rem] p-3 sm:-m-5 sm:p-5 lg:-m-5 lg:p-5`}>
        <header className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/[0.035] p-4 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[color:var(--nexus-accent)]">
              {isAdvanced ? "Personal OS Command Center" : "NEXUS Dashboard"}
            </p>
            <h1 className="mt-2 text-2xl font-black text-white md:text-4xl">
              Welcome, {currentState.profile.displayName?.trim() || currentState.profile.persona}
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-300">
              {currentState.profile.lifeFocus?.trim() ||
                "Track your mission, execution, habits, goals, and weekly momentum from one local-first dashboard."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-200">
              {currentState.profile.mode === "advanced" ? "Advanced HUD" : "Simple Mode"}
            </span>
            <CustomizationTrigger onClick={() => setShowCustomize((open) => !open)} />
          </div>
        </header>

        {showCustomize ? (
          <CustomizePanel
            customization={customization}
            onSave={handleSaveCustomization}
            onReset={handleResetCustomization}
            simpleMode={isSimple}
          />
        ) : null}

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
                  title="Current Streak"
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
                  title={`Level ${dashboardMetrics.xpLevel}`}
                  subtitle="XP"
                  icon="X"
                  value={currentState.stats.xp}
                  helper={`${dashboardMetrics.xpIntoLevel}/250 XP to next level`}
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
                      <p className="text-xs text-slate-400">XP</p>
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
        </section>

        <section className={`grid gap-3 ${isAdvanced ? "lg:grid-cols-2" : ""}`}>
          <TaskPanel
            tasks={currentState.tasks}
            goals={currentState.goals}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            simpleMode={isSimple}
            advanced={isAdvanced}
          />

          <HabitPanel
            habits={currentState.habits}
            onAddHabit={handleAddHabit}
            onToggleHabit={handleToggleHabit}
            onDeleteHabit={handleDeleteHabit}
            onToggleHabitActive={handleToggleHabitActive}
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
              router.push("/onboarding");
            }}
            className="rounded-lg border border-red-400/30 px-4 py-3 text-sm font-bold text-red-200 transition hover:border-nexus-danger hover:bg-red-400/10"
          >
            Reset Onboarding
          </button>
        </div>
      </div>
    </AppShell>
  );
}


```

## app/layout.tsx
```tsx
import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/system/ErrorBoundary";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEXUS Life OS",
  description: "A local-first personal life operating system foundation."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>{children}</ErrorBoundary>
      </body>
    </html>
  );
}

```

# app/api Route Files
No `app/api` directory exists. There are no API route files.

# lib - Every File
## lib/analytics/review-insights.ts
```ts
import { getWeekStart } from "@/lib/planning/week-utils";
import type { DailyReview } from "@/lib/types/nexus-types";

export type ReviewInsights = {
  hasEnoughData: boolean;
  averageMood: number;
  averageEnergy: number;
  mostCommonWeakDay: string | null;
  reviewCompletionStreak: number;
  reviewsThisWeek: number;
};

function weekday(dateKey: string): string {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long"
  });
}

export function calculateReviewInsights(reviews: DailyReview[]): ReviewInsights {
  const sorted = [...reviews].sort((a, b) => b.date.localeCompare(a.date));
  const reviewsThisWeek = reviews.filter(
    (review) => getWeekStart(review.date) === getWeekStart()
  ).length;
  const averageMood =
    reviews.length > 0
      ? Math.round((reviews.reduce((total, review) => total + review.mood, 0) / reviews.length) * 10) / 10
      : 0;
  const averageEnergy =
    reviews.length > 0
      ? Math.round((reviews.reduce((total, review) => total + review.energy, 0) / reviews.length) * 10) / 10
      : 0;
  const weakDays = reviews.filter((review) => review.mood <= 2 || review.energy <= 2);
  const weakDayCounts = weakDays.reduce<Record<string, number>>((counts, review) => {
    const day = weekday(review.date);
    counts[day] = (counts[day] ?? 0) + 1;
    return counts;
  }, {});
  const mostCommonWeakDay =
    Object.entries(weakDayCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  let reviewCompletionStreak = 0;
  let cursor = new Date();

  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    if (!sorted.some((review) => review.date === key)) {
      break;
    }
    reviewCompletionStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    hasEnoughData: reviews.length >= 3,
    averageMood,
    averageEnergy,
    mostCommonWeakDay,
    reviewCompletionStreak,
    reviewsThisWeek
  };
}

```

## lib/analytics/weekly-archive.ts
```ts
import { getCurrentDaySnapshot } from "@/lib/history/daily-history";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import type { DailyHistory, NexusLocalState } from "@/lib/types/nexus-types";

export type WeeklyArchive = {
  weekStart: string;
  weekEnd: string;
  averageScore: number;
  totalXp: number;
  totalTasksCompleted: number;
  totalHabitsCompleted: number;
  reviewsCompleted: number;
  bestDay: DailyHistory | null;
  weakestDay: DailyHistory | null;
};

export function groupDailyHistoryByWeek(
  history: DailyHistory[]
): Record<string, DailyHistory[]> {
  return history.reduce<Record<string, DailyHistory[]>>((groups, day) => {
    const weekStart = getWeekStart(day.date);
    groups[weekStart] = [...(groups[weekStart] ?? []), day];
    return groups;
  }, {});
}

function calculateArchiveForWeek(
  weekStart: string,
  days: DailyHistory[]
): WeeklyArchive {
  const sortedDays = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const bestDay = sortedDays.reduce<DailyHistory | null>(
    (best, day) => (!best || day.dayScore > best.dayScore ? day : best),
    null
  );
  const weakestDay = sortedDays.reduce<DailyHistory | null>(
    (weakest, day) => (!weakest || day.dayScore < weakest.dayScore ? day : weakest),
    null
  );

  return {
    weekStart,
    weekEnd: getWeekEnd(weekStart),
    averageScore:
      sortedDays.length > 0
        ? Math.round(
            sortedDays.reduce((total, day) => total + day.dayScore, 0) /
              sortedDays.length
          )
        : 0,
    totalXp: sortedDays.reduce((total, day) => total + day.xpEarned, 0),
    totalTasksCompleted: sortedDays.reduce(
      (total, day) => total + day.tasksCompleted,
      0
    ),
    totalHabitsCompleted: sortedDays.reduce(
      (total, day) => total + day.habitsCompleted,
      0
    ),
    reviewsCompleted: sortedDays.filter((day) => day.reviewCompleted).length,
    bestDay,
    weakestDay
  };
}

export function calculateWeeklyArchive(
  history: DailyHistory[]
): WeeklyArchive[] {
  const groups = groupDailyHistoryByWeek(history);

  return Object.entries(groups)
    .map(([weekStart, days]) => calculateArchiveForWeek(weekStart, days))
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

export function getCurrentWeekArchive(state: NexusLocalState): WeeklyArchive {
  const current = getCurrentDaySnapshot(state);
  const weekStart = getWeekStart();
  const days = [
    ...state.dailyHistory.filter(
      (day) => getWeekStart(day.date) === weekStart && day.date !== current.date
    ),
    current
  ];

  return calculateArchiveForWeek(weekStart, days);
}

export function getPastWeeks(state: NexusLocalState): WeeklyArchive[] {
  const currentWeek = getWeekStart();

  return calculateWeeklyArchive(state.dailyHistory).filter(
    (week) => week.weekStart !== currentWeek
  );
}

```

## lib/backup/export-backup.ts
```ts
import { APP_VERSION } from "@/lib/settings/settings-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type NexusBackupPayload = {
  app: "NEXUS";
  version: string;
  exportedAt: string;
  data: NexusLocalState;
};

export function createBackupPayload(state: NexusLocalState): NexusBackupPayload {
  return {
    app: "NEXUS",
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: state
  };
}

export function downloadBackupFile(state: NexusLocalState): void {
  if (typeof window === "undefined") {
    return;
  }

  const today = new Date();
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const payload = createBackupPayload(state);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nexus-backup-${dateKey}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

```

## lib/backup/import-backup.ts
```ts
import type { NexusBackupPayload } from "@/lib/backup/export-backup";
import { replaceNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type BackupPreview = {
  version: string;
  exportedAt: string;
  persona: string;
  mode: string;
  tasks: number;
  habits: number;
  goals: number;
  historyRecords: number;
  reviews: number;
  weeklyPlans: number;
};

export function parseBackupFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(JSON.parse(String(reader.result)));
      } catch {
        reject(new Error("This file is not valid JSON."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read this file."));
    reader.readAsText(file);
  });
}

export function validateBackupPayload(payload: unknown): NexusBackupPayload {
  const candidate = payload as Partial<NexusBackupPayload>;

  if (candidate?.app !== "NEXUS") {
    throw new Error("This is not a NEXUS backup file.");
  }

  if (!candidate.data?.profile?.persona || !candidate.data?.profile?.mode) {
    throw new Error("This backup is missing a valid NEXUS profile.");
  }

  return candidate as NexusBackupPayload;
}

export function previewBackupPayload(payload: NexusBackupPayload): BackupPreview {
  const state = payload.data as NexusLocalState;

  return {
    version: payload.version,
    exportedAt: payload.exportedAt,
    persona: state.profile.persona,
    mode: state.profile.mode,
    tasks: Array.isArray(state.tasks) ? state.tasks.length : 0,
    habits: Array.isArray(state.habits) ? state.habits.length : 0,
    goals: Array.isArray(state.goals) ? state.goals.length : 0,
    historyRecords: Array.isArray(state.dailyHistory)
      ? state.dailyHistory.length
      : 0,
    reviews: Array.isArray(state.dailyReviews) ? state.dailyReviews.length : 0,
    weeklyPlans: Array.isArray(state.weeklyPlans) ? state.weeklyPlans.length : 0
  };
}

export function importBackupPayload(payload: NexusBackupPayload): NexusLocalState | null {
  return replaceNexusState(payload.data);
}

```

## lib/customization/customization-storage.ts
```ts
import {
  borderRadiusSizes,
  cardStyles,
  dashboardWidgetKeys,
  defaultDashboardCustomization,
  gradientThemes,
  themeColors
} from "@/lib/customization/default-customization";
import type {
  DashboardCustomization,
  DashboardWidgetKey
} from "@/lib/customization/customization-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function normalizeDashboardCustomization(
  customization: Partial<DashboardCustomization> | undefined
): DashboardCustomization {
  const defaultWidgets = defaultDashboardCustomization.widgets;
  const incomingWidgets =
    customization?.widgets && typeof customization.widgets === "object"
      ? (customization.widgets as Partial<Record<DashboardWidgetKey, boolean>>)
      : ({} as Partial<Record<DashboardWidgetKey, boolean>>);
  const widgets = dashboardWidgetKeys.reduce(
    (nextWidgets, key) => ({
      ...nextWidgets,
      [key]:
        typeof incomingWidgets[key] === "boolean"
          ? incomingWidgets[key]
          : defaultWidgets[key]
    }),
    {} as Record<DashboardWidgetKey, boolean>
  );

  return {
    themeColor:
      customization?.themeColor && themeColors.includes(customization.themeColor)
        ? customization.themeColor
        : defaultDashboardCustomization.themeColor,
    gradientTheme:
      customization?.gradientTheme && gradientThemes.includes(customization.gradientTheme)
        ? customization.gradientTheme
        : defaultDashboardCustomization.gradientTheme,
    cardStyle:
      customization?.cardStyle && cardStyles.includes(customization.cardStyle)
        ? customization.cardStyle
        : defaultDashboardCustomization.cardStyle,
    compactMode:
      typeof customization?.compactMode === "boolean"
        ? customization.compactMode
        : defaultDashboardCustomization.compactMode,
    showAnimations:
      typeof customization?.showAnimations === "boolean"
        ? customization.showAnimations
        : defaultDashboardCustomization.showAnimations,
    borderRadius:
      customization?.borderRadius && borderRadiusSizes.includes(customization.borderRadius)
        ? customization.borderRadius
        : defaultDashboardCustomization.borderRadius,
    widgets
  };
}

export function withDashboardCustomization(
  state: NexusLocalState,
  customization: DashboardCustomization
): NexusLocalState {
  return {
    ...state,
    customization: normalizeDashboardCustomization(customization),
    updatedAt: new Date().toISOString()
  };
}

export function getThemeClasses(customization: DashboardCustomization): string {
  return [
    `theme-${customization.themeColor}`,
    `gradient-${customization.gradientTheme}`,
    `cards-${customization.cardStyle}`,
    `radius-${customization.borderRadius}`,
    customization.compactMode ? "dashboard-compact" : "dashboard-comfortable",
    customization.showAnimations ? "dashboard-animated" : "dashboard-static"
  ].join(" ");
}

export function visibleWidgetCount(customization: DashboardCustomization): number {
  return dashboardWidgetKeys.filter((key) => customization.widgets[key]).length;
}

```

## lib/customization/customization-types.ts
```ts
export type ThemeColor = "purple" | "cyan" | "green" | "amber" | "pink" | "blue" | "custom";
export type GradientTheme =
  | "purple-blue"
  | "cyan-green"
  | "orange-red"
  | "minimal-dark"
  | "royal-purple";
export type CardStyle = "modern" | "glass" | "minimal" | "hud";
export type BorderRadiusSize = "small" | "medium" | "large";

export type DashboardWidgetKey =
  | "dayScore"
  | "xp"
  | "streak"
  | "mission"
  | "tasks"
  | "habits"
  | "goals"
  | "analytics"
  | "heatmap"
  | "lifeAreas"
  | "weeklySummary";

export type DashboardCustomization = {
  themeColor: ThemeColor;
  gradientTheme: GradientTheme;
  cardStyle: CardStyle;
  compactMode: boolean;
  showAnimations: boolean;
  borderRadius: BorderRadiusSize;
  widgets: Record<DashboardWidgetKey, boolean>;
};

```

## lib/customization/default-customization.ts
```ts
import type {
  BorderRadiusSize,
  CardStyle,
  DashboardCustomization,
  DashboardWidgetKey,
  GradientTheme,
  ThemeColor
} from "@/lib/customization/customization-types";

export const dashboardWidgetKeys: DashboardWidgetKey[] = [
  "dayScore",
  "xp",
  "streak",
  "mission",
  "tasks",
  "habits",
  "goals",
  "analytics",
  "heatmap",
  "lifeAreas",
  "weeklySummary"
];

export const themeColors: ThemeColor[] = [
  "purple",
  "cyan",
  "green",
  "amber",
  "pink",
  "blue",
  "custom"
];

export const gradientThemes: GradientTheme[] = [
  "purple-blue",
  "cyan-green",
  "orange-red",
  "minimal-dark",
  "royal-purple"
];

export const cardStyles: CardStyle[] = ["modern", "glass", "minimal", "hud"];
export const borderRadiusSizes: BorderRadiusSize[] = ["small", "medium", "large"];

export const defaultDashboardCustomization: DashboardCustomization = {
  themeColor: "purple",
  gradientTheme: "purple-blue",
  cardStyle: "glass",
  compactMode: true,
  showAnimations: true,
  borderRadius: "medium",
  widgets: {
    dayScore: true,
    xp: true,
    streak: true,
    mission: true,
    tasks: true,
    habits: true,
    goals: true,
    analytics: true,
    heatmap: true,
    lifeAreas: true,
    weeklySummary: true
  }
};

```

## lib/dashboard/dashboard-metrics.ts
```ts
import { getCurrentWeekArchive } from "@/lib/analytics/weekly-archive";
import { calculateCompletionStats } from "@/lib/gamification/score";
import { calculateGoalAlignmentPercent } from "@/lib/goals/goal-utils";
import { calculateLifeAreaScores } from "@/lib/life-areas/life-area-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function calculateDashboardMetrics(state: NexusLocalState) {
  const completion = calculateCompletionStats(state.tasks, state.habits);
  const week = getCurrentWeekArchive(state);
  const activeHabits = state.habits.filter((habit) => habit.active !== false);
  const activeGoals = state.goals.filter((goal) => !goal.completed);
  const averageGoalProgress = state.goals.length
    ? Math.round(state.goals.reduce((sum, goal) => sum + goal.progress, 0) / state.goals.length)
    : 0;
  const xpLevel = Math.max(1, Math.floor(state.stats.xp / 250) + 1);
  const xpIntoLevel = state.stats.xp % 250;
  const lifeAreaScores = calculateLifeAreaScores({
    goals: state.goals,
    tasks: state.tasks,
    habits: state.habits,
    reviews: state.dailyReviews
  });

  return {
    completion,
    week,
    activeHabits,
    activeGoals,
    averageGoalProgress,
    goalAlignmentPercent: calculateGoalAlignmentPercent(state.tasks),
    xpLevel,
    xpIntoLevel,
    xpLevelPercent: Math.round((xpIntoLevel / 250) * 100),
    lifeAreaScores,
    chartScores: [...state.dailyHistory]
      .slice(-7)
      .map((day) => day.dayScore)
      .concat([state.stats.dayScore])
      .slice(-7)
  };
}

```

## lib/dev/seed-stress-data.ts
```ts
import { getTaskXpValue } from "@/lib/gamification/xp";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import type {
  DailyHistory,
  Goal,
  GoalProgressLog,
  Habit,
  NexusLocalState,
  Task,
  WeeklyPlan
} from "@/lib/types/nexus-types";

export function createStressDataState(baseState: NexusLocalState): NexusLocalState {
  const now = new Date().toISOString();
  const tasks: Task[] = Array.from({ length: 100 }, (_, index) => ({
    id: `stress-task-${index}`,
    title: `Stress task ${index + 1}`,
    completed: index % 3 === 0,
    priority: index % 2 === 0 ? "medium" : "low",
    personaCategory: baseState.profile.persona,
    xpValue: getTaskXpValue(index % 2 === 0 ? "medium" : "low"),
    recurrence: "none",
    createdAt: now,
    completedAt: index % 3 === 0 ? now : null
  }));
  const habits: Habit[] = Array.from({ length: 50 }, (_, index) => ({
    id: `stress-habit-${index}`,
    title: `Stress habit ${index + 1}`,
    completedToday: index % 2 === 0,
    streak: index % 7,
    createdAt: now,
    lastCompletedAt: index % 2 === 0 ? now : null,
    recurrence: "daily",
    active: index % 5 !== 0
  }));
  const goals: Goal[] = Array.from({ length: 20 }, (_, index) => ({
    id: `stress-goal-${index}`,
    title: `Stress goal ${index + 1}`,
    category: "personal",
    lifeArea: "Discipline",
    timeframe: "monthly",
    progress: (index * 5) % 101,
    completed: index % 10 === 0,
    createdAt: now,
    updatedAt: now
  }));
  const dailyHistory: DailyHistory[] = Array.from({ length: 60 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - index);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return {
      id: `stress-history-${index}`,
      date: dateKey,
      dayScore: (index * 7) % 101,
      xpEarned: index * 10,
      tasksCompleted: index % 8,
      totalTasks: 10,
      habitsCompleted: index % 5,
      totalHabits: 7,
      completedTaskTitles: [],
      completedHabitTitles: [],
      missionText: `Mission ${index}`,
      reviewCompleted: index % 2 === 0,
      mood: 3,
      energy: 3,
      activeGoalsCount: 5,
      completedGoalsCount: 2,
      goalAlignmentPercent: 50,
      persona: baseState.profile.persona,
      mode: baseState.profile.mode,
      createdAt: now,
      updatedAt: now
    };
  });
  const goalProgressLogs: GoalProgressLog[] = Array.from({ length: 30 }, (_, index) => ({
    id: `stress-log-${index}`,
    goalId: goals[index % goals.length].id,
    goalTitle: goals[index % goals.length].title,
    previousProgress: index,
    newProgress: index + 1,
    date: dailyHistory[index % dailyHistory.length].date,
    createdAt: now
  }));
  const weeklyPlans: WeeklyPlan[] = Array.from({ length: 8 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - index * 7);
    const weekStart = getWeekStart(date);
    return {
      id: `stress-plan-${index}`,
      weekStart,
      weekEnd: getWeekEnd(weekStart),
      focus: `Stress focus ${index + 1}`,
      priorities: ["One", "Two", "Three"],
      notes: "",
      plannedTaskIds: [],
      plannedHabitIds: [],
      linkedGoalIds: goals.slice(0, 3).map((goal) => goal.id),
      createdAt: now,
      updatedAt: now
    };
  });

  return {
    ...baseState,
    tasks,
    habits,
    goals,
    dailyHistory,
    goalProgressLogs,
    weeklyPlans
  };
}

// Dev-only usage example:
// const stressState = createStressDataState(currentState);
// saveNexusState(stressState);

```

## lib/gamification/score.ts
```ts
import type { Habit, Task } from "@/lib/types/nexus-types";

export type CompletionStats = {
  completedTasks: number;
  totalTasks: number;
  completedHabits: number;
  totalHabits: number;
  taskCompletionPercent: number;
  habitCompletionPercent: number;
  dayScore: number;
};

export function calculateCompletionStats(
  tasks: Task[],
  habits: Habit[]
): CompletionStats {
  const totalTasks = tasks.length;
  const totalHabits = habits.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const completedHabits = habits.filter((habit) => habit.completedToday).length;
  const taskCompletionPercent =
    totalTasks > 0 ? completedTasks / totalTasks : 0;
  const habitCompletionPercent =
    totalHabits > 0 ? completedHabits / totalHabits : 0;
  const dayScore =
    totalTasks === 0 && totalHabits === 0
      ? 0
      : Math.round(taskCompletionPercent * 60 + habitCompletionPercent * 40);

  return {
    completedTasks,
    totalTasks,
    completedHabits,
    totalHabits,
    taskCompletionPercent,
    habitCompletionPercent,
    dayScore
  };
}

```

## lib/gamification/streak.ts
```ts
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
      message: "Streak active. Keep the chain alive."
    };
  }

  if (yesterdayFailed && dayBeforeYesterdayFailed) {
    return {
      streak: 0,
      status: "broken",
      message: "Streak broken. Restart with one strong day."
    };
  }

  return {
    streak,
    status: "at-risk",
    message: "Streak at risk. Reach 70% today to recover."
  };
}

```

## lib/gamification/xp.ts
```ts
import type { Habit, Task, TaskPriority } from "@/lib/types/nexus-types";

export const TASK_XP_BY_PRIORITY: Record<TaskPriority, number> = {
  low: 10,
  medium: 20,
  high: 35
};

export const HABIT_COMPLETION_XP = 20;

export function getTaskXpValue(priority: TaskPriority): number {
  return TASK_XP_BY_PRIORITY[priority];
}

export function calculateTaskXp(tasks: Task[]): number {
  return tasks.reduce((total, task) => {
    return task.completed ? total + task.xpValue : total;
  }, 0);
}

export function calculateHabitXp(habits: Habit[]): number {
  return habits.reduce((total, habit) => {
    return habit.completedToday ? total + HABIT_COMPLETION_XP : total;
  }, 0);
}

export function calculateTotalXp(tasks: Task[], habits: Habit[]): number {
  return calculateTaskXp(tasks) + calculateHabitXp(habits);
}

```

## lib/goals/goal-history.ts
```ts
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

```

## lib/goals/goal-utils.ts
```ts
import type {
  Goal,
  GoalCategory,
  GoalTimeframe,
  LifeArea,
  Task
} from "@/lib/types/nexus-types";

export const goalCategories: GoalCategory[] = [
  "personal",
  "career",
  "health",
  "learning",
  "spiritual",
  "family",
  "custom"
];

export const goalTimeframes: GoalTimeframe[] = [
  "daily",
  "weekly",
  "monthly",
  "yearly",
  "life"
];

export const lifeAreas: LifeArea[] = [
  "Career",
  "Health",
  "Learning",
  "Family",
  "Spiritual",
  "Finance",
  "Creativity",
  "Discipline",
  "Custom"
];

export function inferLifeAreaFromCategory(category: GoalCategory): LifeArea {
  const map: Record<GoalCategory, LifeArea> = {
    career: "Career",
    health: "Health",
    learning: "Learning",
    spiritual: "Spiritual",
    family: "Family",
    personal: "Discipline",
    custom: "Custom"
  };

  return map[category];
}

export function clampGoalProgress(progress: number): number {
  if (Number.isNaN(progress)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(progress)));
}

export function calculateGoalAlignmentPercent(tasks: Task[]): number {
  if (tasks.length === 0) {
    return 0;
  }

  const linkedTasks = tasks.filter((task) => Boolean(task.goalId)).length;
  return Math.round((linkedTasks / tasks.length) * 100);
}

export function getGoalTitle(goals: Goal[], goalId?: string): string | null {
  if (!goalId) {
    return null;
  }

  return goals.find((goal) => goal.id === goalId)?.title ?? null;
}

export function getActiveGoals(goals: Goal[]): Goal[] {
  return goals.filter((goal) => !goal.completed);
}

export function getCompletedGoals(goals: Goal[]): Goal[] {
  return goals.filter((goal) => goal.completed);
}

```

## lib/history/daily-history.ts
```ts
import { calculateCompletionStats } from "@/lib/gamification/score";
import { calculateTotalXp } from "@/lib/gamification/xp";
import {
  calculateGoalAlignmentPercent,
  getActiveGoals,
  getCompletedGoals
} from "@/lib/goals/goal-utils";
import { generateRecurringTasksForState } from "@/lib/planning/recurring";
import { getTodayKey } from "@/lib/planning/week-utils";
import type {
  DailyHistory,
  NexusLocalState
} from "@/lib/types/nexus-types";

export { getTodayKey } from "@/lib/planning/week-utils";

export type WeeklySummary = {
  averageDayScore: number;
  totalXpEarned: number;
  totalCompletedTasks: number;
  totalCompletedHabits: number;
  bestDay: DailyHistory | null;
  weakestDay: DailyHistory | null;
  days: DailyHistory[];
};

export function shouldResetDailyState(
  lastActiveDate: string | null | undefined,
  todayKey = getTodayKey()
): boolean {
  return Boolean(lastActiveDate) && lastActiveDate !== todayKey;
}

export function createDailySnapshot(
  state: NexusLocalState,
  date = state.lastActiveDate || getTodayKey()
): DailyHistory {
  const now = new Date().toISOString();
  const completion = calculateCompletionStats(state.tasks, state.habits);
  const review = state.dailyReviews.find((item) => item.date === date);

  return {
    id: `history-${date}`,
    date,
    dayScore: completion.dayScore,
    xpEarned: calculateTotalXp(state.tasks, state.habits),
    tasksCompleted: completion.completedTasks,
    totalTasks: completion.totalTasks,
    habitsCompleted: completion.completedHabits,
    totalHabits: completion.totalHabits,
    completedTaskTitles: state.tasks
      .filter((task) => task.completed)
      .map((task) => task.title),
    completedHabitTitles: state.habits
      .filter((habit) => habit.completedToday)
      .map((habit) => habit.title),
    missionText:
      state.dailyMission.date === date ? state.dailyMission.text : "",
    reviewCompleted: Boolean(review),
    mood: review?.mood ?? null,
    energy: review?.energy ?? null,
    activeGoalsCount: getActiveGoals(state.goals).length,
    completedGoalsCount: getCompletedGoals(state.goals).length,
    goalAlignmentPercent: calculateGoalAlignmentPercent(state.tasks),
    persona: state.profile.persona,
    mode: state.profile.mode,
    createdAt: now,
    updatedAt: now
  };
}

function upsertDailyHistory(
  dailyHistory: DailyHistory[],
  snapshot: DailyHistory
): DailyHistory[] {
  const existingRecord = dailyHistory.find(
    (record) => record.date === snapshot.date
  );

  if (!existingRecord) {
    return [...dailyHistory, snapshot].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }

  return dailyHistory
    .map((record) =>
      record.date === snapshot.date
        ? {
            ...snapshot,
            createdAt: record.createdAt,
            updatedAt: new Date().toISOString()
          }
        : record
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function resetForNewDay(
  state: NexusLocalState,
  todayKey = getTodayKey()
): NexusLocalState {
  const snapshot = createDailySnapshot(state);

  return {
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
    dailyMission: {
      id: `mission-${todayKey}`,
      date: todayKey,
      text: state.tomorrowFocus?.trim() ?? "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    dailyHistory: upsertDailyHistory(state.dailyHistory, snapshot),
    lastActiveDate: todayKey,
    dayStartCompletedForDate: null,
    dayEndCompletedForDate: null,
    updatedAt: new Date().toISOString()
  };
}

export function ensureDailyStateFresh(
  state: NexusLocalState,
  todayKey = getTodayKey()
): NexusLocalState {
  if (!state.lastActiveDate) {
    return {
      ...state,
      lastActiveDate: todayKey
    };
  }

  if (!shouldResetDailyState(state.lastActiveDate, todayKey)) {
    return state;
  }

  return generateRecurringTasksForState(resetForNewDay(state, todayKey), todayKey);
}

export function getCurrentDaySnapshot(state: NexusLocalState): DailyHistory {
  return createDailySnapshot(state, getTodayKey());
}

export function getLastSevenDays(state: NexusLocalState): DailyHistory[] {
  const currentDay = getCurrentDaySnapshot(state);
  const recordsByDate = new Map<string, DailyHistory>();

  state.dailyHistory.forEach((record) => {
    recordsByDate.set(record.date, record);
  });
  recordsByDate.set(currentDay.date, currentDay);

  return Array.from(recordsByDate.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);
}

export function calculateWeeklySummary(state: NexusLocalState): WeeklySummary {
  const days = getLastSevenDays(state);
  const totalXpEarned = days.reduce((total, day) => total + day.xpEarned, 0);
  const totalCompletedTasks = days.reduce(
    (total, day) => total + day.tasksCompleted,
    0
  );
  const totalCompletedHabits = days.reduce(
    (total, day) => total + day.habitsCompleted,
    0
  );
  const averageDayScore =
    days.length > 0
      ? Math.round(
          days.reduce((total, day) => total + day.dayScore, 0) / days.length
        )
      : 0;
  const bestDay = days.reduce<DailyHistory | null>((best, day) => {
    return !best || day.dayScore > best.dayScore ? day : best;
  }, null);
  const weakestDay = days.reduce<DailyHistory | null>((weakest, day) => {
    return !weakest || day.dayScore < weakest.dayScore ? day : weakest;
  }, null);

  return {
    averageDayScore,
    totalXpEarned,
    totalCompletedTasks,
    totalCompletedHabits,
    bestDay,
    weakestDay,
    days
  };
}

```

## lib/life-areas/life-area-utils.ts
```ts
import { inferLifeAreaFromCategory, lifeAreas } from "@/lib/goals/goal-utils";
import type {
  DailyReview,
  Goal,
  Habit,
  LifeArea,
  Task
} from "@/lib/types/nexus-types";

export type LifeAreaScore = {
  lifeArea: LifeArea;
  score: number;
  activeGoalCount: number;
  completedGoalCount: number;
  linkedExecutionRate: number;
};

export function getLifeAreaFromGoal(goal: Goal): LifeArea {
  return goal.lifeArea ?? inferLifeAreaFromCategory(goal.category);
}

function relatedHabitRate(habits: Habit[], area: LifeArea): number {
  const related = habits.filter((habit) =>
    habit.title.toLowerCase().includes(area.toLowerCase())
  );

  if (related.length === 0) {
    return 0;
  }

  return Math.round(
    (related.filter((habit) => habit.completedToday).length / related.length) * 100
  );
}

export function calculateLifeAreaScores({
  goals,
  tasks,
  habits,
  reviews
}: {
  goals: Goal[];
  tasks: Task[];
  habits: Habit[];
  reviews: DailyReview[];
}): LifeAreaScore[] {
  const reviewConsistency = Math.min(100, reviews.length * 14);

  return lifeAreas.map((lifeArea) => {
    const areaGoals = goals.filter((goal) => getLifeAreaFromGoal(goal) === lifeArea);
    const activeGoalCount = areaGoals.filter((goal) => !goal.completed).length;
    const completedGoalCount = areaGoals.filter((goal) => goal.completed).length;
    const goalProgress =
      areaGoals.length > 0
        ? Math.round(
            areaGoals.reduce((total, goal) => total + goal.progress, 0) /
              areaGoals.length
          )
        : 0;
    const goalIds = new Set(areaGoals.map((goal) => goal.id));
    const linkedTasks = tasks.filter((task) => task.goalId && goalIds.has(task.goalId));
    const linkedExecutionRate =
      linkedTasks.length > 0
        ? Math.round(
            (linkedTasks.filter((task) => task.completed).length / linkedTasks.length) *
              100
          )
        : 0;
    const habitRate = relatedHabitRate(habits, lifeArea);
    const score = Math.round(
      goalProgress * 0.5 +
        linkedExecutionRate * 0.25 +
        habitRate * 0.15 +
        reviewConsistency * 0.1
    );

    return {
      lifeArea,
      score,
      activeGoalCount,
      completedGoalCount,
      linkedExecutionRate
    };
  });
}

export function getWeakestLifeArea(scores: LifeAreaScore[]): LifeAreaScore | null {
  return scores.length
    ? scores.reduce((weakest, score) =>
        score.score < weakest.score ? score : weakest
      )
    : null;
}

export function getStrongestLifeArea(scores: LifeAreaScore[]): LifeAreaScore | null {
  return scores.length
    ? scores.reduce((strongest, score) =>
        score.score > strongest.score ? score : strongest
      )
    : null;
}

```

## lib/personas/persona-defaults.ts
```ts
import type { Habit, Task, UserPersona } from "@/lib/types/nexus-types";
import { getTaskXpValue } from "@/lib/gamification/xp";

type PersonaDefaults = {
  tasks: string[];
  habits: string[];
  mission: string;
  goalPulse: string;
};

const personaDefaults: Record<UserPersona, PersonaDefaults> = {
  Student: {
    tasks: ["Study 1 hour", "Revise notes", "Avoid distraction"],
    habits: ["Deep work block", "Revision habit", "Distraction check"],
    mission: "Protect one focused study block today.",
    goalPulse: "Learning momentum is online."
  },
  "Job Seeker": {
    tasks: ["Apply to 3 jobs", "Practice coding", "Improve resume"],
    habits: ["Application streak", "Interview practice", "Resume polish"],
    mission: "Move one step closer to the right opportunity.",
    goalPulse: "Career signal is building."
  },
  "Business Owner": {
    tasks: ["Review sales", "Contact leads", "Improve product"],
    habits: ["Sales review", "Lead outreach", "Product improvement"],
    mission: "Strengthen the business engine today.",
    goalPulse: "Growth systems are warming up."
  },
  Creator: {
    tasks: ["Create one post", "Learn editing", "Plan content"],
    habits: ["Daily creation", "Skill practice", "Content planning"],
    mission: "Publish or prepare one meaningful creative asset.",
    goalPulse: "Creative output is charging."
  },
  Parent: {
    tasks: ["Family time", "Health check", "Plan tomorrow"],
    habits: ["Presence", "Wellbeing check", "Evening plan"],
    mission: "Create one calm, connected moment.",
    goalPulse: "Family rhythm is steady."
  },
  "Fitness Focused": {
    tasks: ["Workout", "Drink water", "Track sleep"],
    habits: ["Training", "Hydration", "Sleep tracking"],
    mission: "Complete the next healthy rep.",
    goalPulse: "Body system is active."
  },
  "Spiritual Growth": {
    tasks: ["Meditation", "Prayer / reflection", "Read wisdom"],
    habits: ["Stillness", "Reflection", "Wisdom reading"],
    mission: "Return to your center before the day speeds up.",
    goalPulse: "Inner alignment is stabilizing."
  },
  "Retired / Elder": {
    tasks: ["Walk", "Medicine reminder", "Call family"],
    habits: ["Gentle walk", "Medicine routine", "Family connection"],
    mission: "Keep today simple, healthy, and connected.",
    goalPulse: "Wellbeing rhythm is present."
  },
  Custom: {
    tasks: [],
    habits: [],
    mission: "Choose one small mission for today.",
    goalPulse: "Your custom system is ready."
  }
};

const toId = (persona: UserPersona, title: string, index: number) =>
  `${persona.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}-${index}`;

export function getPersonaDefaults(persona: UserPersona): PersonaDefaults {
  return personaDefaults[persona];
}

export function createDefaultTasks(persona: UserPersona): Task[] {
  const now = new Date().toISOString();

  return getPersonaDefaults(persona).tasks.map((title, index) => ({
    id: toId(persona, title, index),
    title,
    completed: false,
    priority: "medium",
    personaCategory: persona,
    xpValue: getTaskXpValue("medium"),
    recurrence: "none",
    createdAt: now,
    completedAt: null
  }));
}

export function createDefaultHabits(persona: UserPersona): Habit[] {
  const now = new Date().toISOString();

  return getPersonaDefaults(persona).habits.map((title, index) => ({
    id: toId(persona, title, index),
    title,
    completedToday: false,
    streak: 0,
    createdAt: now,
    lastCompletedAt: null,
    recurrence: "daily",
    active: true
  }));
}

export const personaOptions = Object.keys(personaDefaults) as UserPersona[];

```

## lib/planning/recurring.ts
```ts
import { getTaskXpValue } from "@/lib/gamification/xp";
import { getTodayKey, getWeekStart } from "@/lib/planning/week-utils";
import type {
  NexusLocalState,
  RecurringTaskTemplate,
  Task
} from "@/lib/types/nexus-types";

function idFor(template: RecurringTaskTemplate, key: string): string {
  return `task-${template.id}-${key}`;
}

function hasGeneratedTask(tasks: Task[], templateId: string, key: string): boolean {
  return tasks.some(
    (task) =>
      task.sourceRecurringId === templateId &&
      (task.id === idFor({ id: templateId } as RecurringTaskTemplate, key) ||
        task.createdAt.startsWith(key))
  );
}

export function generateRecurringTasksForState(
  state: NexusLocalState,
  todayKey = getTodayKey()
): NexusLocalState {
  const weekKey = getWeekStart(todayKey);
  const generatedTasks: Task[] = [];
  const templates = state.recurringTaskTemplates.map((template) => {
    if (!template.active) {
      return template;
    }

    const generationKey = template.recurrence === "daily" ? todayKey : weekKey;
    if (hasGeneratedTask([...state.tasks, ...generatedTasks], template.id, generationKey)) {
      return template;
    }

    generatedTasks.push({
      id: idFor(template, generationKey),
      title: template.title,
      completed: false,
      priority: template.priority,
      personaCategory:
        template.personaCategory === "custom"
          ? state.profile.persona
          : template.personaCategory,
      xpValue: getTaskXpValue(template.priority),
      goalId: template.goalId,
      recurrence: template.recurrence,
      sourceRecurringId: template.id,
      createdAt: `${todayKey}T00:00:00.000`,
      completedAt: null
    });

    return {
      ...template,
      lastGeneratedAt: generationKey,
      updatedAt: new Date().toISOString()
    };
  });

  if (generatedTasks.length === 0) {
    return state;
  }

  return {
    ...state,
    tasks: [...generatedTasks, ...state.tasks],
    recurringTaskTemplates: templates
  };
}

```

## lib/planning/weekly-progress.ts
```ts
import { getCurrentDaySnapshot } from "@/lib/history/daily-history";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type WeeklyProgress = {
  averageDayScore: number;
  xpEarned: number;
  tasksCompleted: number;
  habitsCompleted: number;
  linkedGoalsCount: number;
  priorityCompletionEstimate: number;
};

export function calculateWeeklyProgress(state: NexusLocalState): WeeklyProgress {
  const start = getWeekStart();
  const end = getWeekEnd();
  const current = getCurrentDaySnapshot(state);
  const records = [...state.dailyHistory.filter((day) => day.date >= start && day.date <= end), current];
  const unique = Array.from(new Map(records.map((day) => [day.date, day])).values());
  const plan = state.weeklyPlans.find((item) => item.weekStart === start);
  const completedPriorityCount =
    plan?.priorities.filter((priority) => priority.trim().length > 0).length ?? 0;

  return {
    averageDayScore:
      unique.length > 0
        ? Math.round(unique.reduce((total, day) => total + day.dayScore, 0) / unique.length)
        : 0,
    xpEarned: unique.reduce((total, day) => total + day.xpEarned, 0),
    tasksCompleted: unique.reduce((total, day) => total + day.tasksCompleted, 0),
    habitsCompleted: unique.reduce((total, day) => total + day.habitsCompleted, 0),
    linkedGoalsCount: plan?.linkedGoalIds.length ?? 0,
    priorityCompletionEstimate:
      plan && plan.priorities.length > 0
        ? Math.round((completedPriorityCount / 3) * 100)
        : 0
  };
}

```

## lib/planning/week-utils.ts
```ts
export function getTodayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseLocalDate(date: string | Date): Date {
  if (date instanceof Date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) {
    return new Date();
  }

  return new Date(year, month - 1, day);
}

export function getWeekStart(date: string | Date = new Date()): string {
  const localDate = parseLocalDate(date);
  const day = localDate.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  localDate.setDate(localDate.getDate() + diff);
  return getTodayKey(localDate);
}

export function getWeekEnd(date: string | Date = new Date()): string {
  const start = parseLocalDate(getWeekStart(date));
  start.setDate(start.getDate() + 6);
  return getTodayKey(start);
}

export function getCurrentWeekKey(): string {
  return getWeekStart();
}

export function isDateInCurrentWeek(date: string): boolean {
  const target = getTodayKey(parseLocalDate(date));
  return target >= getWeekStart() && target <= getWeekEnd();
}

export function getWeekRangeLabel(weekStart: string, weekEnd: string): string {
  const start = parseLocalDate(weekStart).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });
  const end = parseLocalDate(weekEnd).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });

  return `${start} - ${end}`;
}

```

## lib/settings/settings-utils.ts
```ts
import type { NexusLocalState } from "@/lib/types/nexus-types";

export const APP_VERSION = "0.7.0";

export function trimWithLimit(value: string, maxLength: number): string {
  return value.trim().replace(/\s+/g, " ").slice(0, maxLength);
}

export function getStateCounts(state: NexusLocalState) {
  return {
    tasks: state.tasks.length,
    habits: state.habits.length,
    goals: state.goals.length,
    historyRecords: state.dailyHistory.length,
    reviews: state.dailyReviews.length,
    weeklyPlans: state.weeklyPlans.length,
    goalProgressLogs: state.goalProgressLogs.length
  };
}

export function isBackupRecommended(
  state: NexusLocalState,
  localDataSize: number
): boolean {
  return (
    state.dailyHistory.length >= 7 ||
    state.goals.length >= 3 ||
    localDataSize > 100 * 1024
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round((bytes / 1024) * 10) / 10} KB`;
  }

  return `${Math.round((bytes / 1024 / 1024) * 10) / 10} MB`;
}

```

## lib/storage/local-storage.ts
```ts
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
import type {
  DailyHistory,
  DailyMission,
  DailyReview,
  Goal,
  GoalCategory,
  GoalProgressLog,
  GoalTimeframe,
  Habit,
  NexusLocalState,
  RecurringTaskTemplate,
  ReviewRating,
  Task,
  TaskRecurrence,
  TaskPriority,
  WeeklyPlan,
  UserProfile
} from "@/lib/types/nexus-types";

export const NEXUS_STORAGE_KEY = "nexus_local_state";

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
    persona: profile.persona,
    mode: profile.mode,
    displayName:
      typeof profile.displayName === "string" ? profile.displayName : "",
    lifeFocus: typeof profile.lifeFocus === "string" ? profile.lifeFocus : "",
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

  return {
    id:
      typeof task.id === "string" && task.id.length > 0
        ? task.id
        : `task-${createdAt}-${index}`,
    title:
      typeof task.title === "string" && task.title.trim().length > 0
        ? task.title.trim()
        : "Untitled task",
    completed: Boolean(task.completed),
    priority,
    personaCategory: task.personaCategory ?? profile.persona,
    xpValue: typeof task.xpValue === "number" ? task.xpValue : getTaskXpValue(priority),
    goalId:
      typeof task.goalId === "string" && task.goalId.length > 0
        ? task.goalId
        : undefined,
    recurrence: isTaskRecurrence(task.recurrence) ? task.recurrence : "none",
    sourceRecurringId:
      typeof task.sourceRecurringId === "string" && task.sourceRecurringId.length > 0
        ? task.sourceRecurringId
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
  const progress = clampGoalProgress(
    typeof goal.progress === "number" ? goal.progress : 0
  );

  return {
    id:
      typeof goal.id === "string" && goal.id.length > 0
        ? goal.id
        : `goal-${createdAt}-${index}`,
    title:
      typeof goal.title === "string" && goal.title.trim().length > 0
        ? goal.title.trim()
        : "Untitled goal",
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
        ? log.id
        : `goal-log-${log.goalId}-${log.date}-${index}`,
    goalId: log.goalId,
    goalTitle: log.goalTitle,
    previousProgress:
      typeof log.previousProgress === "number"
        ? clampGoalProgress(log.previousProgress)
        : 0,
    newProgress:
      typeof log.newProgress === "number"
        ? clampGoalProgress(log.newProgress)
        : 0,
    date: log.date,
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
        ? mission.id
        : `mission-${todayKey}`,
    date:
      typeof mission?.date === "string" && mission.date.length > 0
        ? mission.date
        : todayKey,
    text:
      typeof mission?.text === "string"
        ? mission.text
        : fallbackText,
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
    date: review.date,
    wins: typeof review.wins === "string" ? review.wins : "",
    challenges: typeof review.challenges === "string" ? review.challenges : "",
    mood: isReviewRating(review.mood) ? review.mood : 3,
    energy: isReviewRating(review.energy) ? review.energy : 3,
    lesson: typeof review.lesson === "string" ? review.lesson : "",
    tomorrowFocus:
      typeof review.tomorrowFocus === "string" ? review.tomorrowFocus : "",
    createdAt: typeof review.createdAt === "string" ? review.createdAt : now,
    updatedAt: typeof review.updatedAt === "string" ? review.updatedAt : now
  };
}

function normalizeHabit(habit: Partial<Habit>, index: number): Habit {
  const createdAt =
    typeof habit.createdAt === "string" ? habit.createdAt : new Date().toISOString();

  return {
    id:
      typeof habit.id === "string" && habit.id.length > 0
        ? habit.id
        : `habit-${createdAt}-${index}`,
    title:
      typeof habit.title === "string" && habit.title.trim().length > 0
        ? habit.title.trim()
        : "Untitled habit",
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

  return {
    id:
      typeof template.id === "string" && template.id.length > 0
        ? template.id
        : `recurring-task-${createdAt}-${index}`,
    title:
      typeof template.title === "string" && template.title.trim().length > 0
        ? template.title.trim()
        : "Untitled recurring task",
    priority,
    personaCategory: template.personaCategory ?? "custom",
    goalId:
      typeof template.goalId === "string" && template.goalId.length > 0
        ? template.goalId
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
      ? plan.weekStart
      : getWeekStart();
  const weekEnd =
    typeof plan.weekEnd === "string" && plan.weekEnd.length > 0
      ? plan.weekEnd
      : getWeekEnd(weekStart);

  return {
    id:
      typeof plan.id === "string" && plan.id.length > 0
        ? plan.id
        : `weekly-plan-${weekStart}-${index}`,
    weekStart,
    weekEnd,
    focus: typeof plan.focus === "string" ? plan.focus : "",
    priorities: Array.isArray(plan.priorities)
      ? plan.priorities
          .filter((priority): priority is string => typeof priority === "string")
          .map((priority) => priority.trim())
          .filter(Boolean)
          .slice(0, 3)
      : [],
    notes: typeof plan.notes === "string" ? plan.notes : "",
    plannedTaskIds: Array.isArray(plan.plannedTaskIds)
      ? plan.plannedTaskIds.filter((id): id is string => typeof id === "string")
      : [],
    plannedHabitIds: Array.isArray(plan.plannedHabitIds)
      ? plan.plannedHabitIds.filter((id): id is string => typeof id === "string")
      : [],
    linkedGoalIds: Array.isArray(plan.linkedGoalIds)
      ? plan.linkedGoalIds.filter((id): id is string => typeof id === "string")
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
        ? record.id
        : `history-${record.date}-${index}`,
    date: record.date,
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
        )
      : [],
    completedHabitTitles: Array.isArray(record.completedHabitTitles)
      ? record.completedHabitTitles.filter(
          (title): title is string => typeof title === "string"
        )
      : [],
    missionText: typeof record.missionText === "string" ? record.missionText : "",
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
    persona: record.persona ?? "Custom",
    mode: record.mode === "advanced" ? "advanced" : "simple",
    createdAt: typeof record.createdAt === "string" ? record.createdAt : now,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : now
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
  const lastActiveDate =
    typeof state.lastActiveDate === "string" && state.lastActiveDate.length > 0
      ? state.lastActiveDate
      : getTodayKey();

  const normalizedState = refreshNexusStats({
    ...state,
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
        ? state.dayStartCompletedForDate
        : null,
    dayEndCompletedForDate:
      typeof state.dayEndCompletedForDate === "string"
        ? state.dayEndCompletedForDate
        : null,
    tomorrowFocus:
      typeof state.tomorrowFocus === "string" ? state.tomorrowFocus : "",
    dailyHistory,
    lastActiveDate,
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

  const refreshedState = refreshNexusStats(state);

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

```

## lib/types/nexus-types.ts
```ts
import type { DashboardCustomization } from "@/lib/customization/customization-types";

export type UserPersona =
  | "Student"
  | "Job Seeker"
  | "Business Owner"
  | "Creator"
  | "Parent"
  | "Fitness Focused"
  | "Spiritual Growth"
  | "Retired / Elder"
  | "Custom";

export type UserMode = "simple" | "advanced";

export type TaskPriority = "low" | "medium" | "high";
export type TaskRecurrence = "none" | "daily" | "weekly";
export type ActiveRecurrence = "daily" | "weekly";

export type GoalCategory =
  | "personal"
  | "career"
  | "health"
  | "learning"
  | "spiritual"
  | "family"
  | "custom";

export type GoalTimeframe = "daily" | "weekly" | "monthly" | "yearly" | "life";
export type LifeArea =
  | "Career"
  | "Health"
  | "Learning"
  | "Family"
  | "Spiritual"
  | "Finance"
  | "Creativity"
  | "Discipline"
  | "Custom";

export type ReviewRating = 1 | 2 | 3 | 4 | 5;

export type UserProfile = {
  persona: UserPersona;
  mode: UserMode;
  displayName?: string;
  lifeFocus?: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  title: string;
  completed: boolean;
  priority: TaskPriority;
  personaCategory: UserPersona;
  xpValue: number;
  goalId?: string;
  recurrence?: TaskRecurrence;
  sourceRecurringId?: string;
  createdAt: string;
  completedAt: string | null;
};

export type Habit = {
  id: string;
  title: string;
  completedToday: boolean;
  streak: number;
  createdAt: string;
  lastCompletedAt: string | null;
  recurrence?: ActiveRecurrence;
  active?: boolean;
};

export type RecurringTaskTemplate = {
  id: string;
  title: string;
  priority: TaskPriority;
  personaCategory: UserPersona | "custom";
  goalId?: string;
  recurrence: ActiveRecurrence;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastGeneratedAt?: string;
};

export type DailyMission = {
  id: string;
  date: string;
  text: string;
  createdAt: string;
  updatedAt: string;
};

export type Goal = {
  id: string;
  title: string;
  category: GoalCategory;
  lifeArea?: LifeArea;
  timeframe: GoalTimeframe;
  progress: number;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GoalProgressLog = {
  id: string;
  goalId: string;
  goalTitle: string;
  previousProgress: number;
  newProgress: number;
  date: string;
  createdAt: string;
};

export type DailyReview = {
  date: string;
  wins: string;
  challenges: string;
  mood: ReviewRating;
  energy: ReviewRating;
  lesson: string;
  tomorrowFocus: string;
  createdAt: string;
  updatedAt: string;
};

export type WeeklyPlan = {
  id: string;
  weekStart: string;
  weekEnd: string;
  focus: string;
  priorities: string[];
  notes: string;
  plannedTaskIds: string[];
  plannedHabitIds: string[];
  linkedGoalIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type DailyHistory = {
  id: string;
  date: string;
  dayScore: number;
  xpEarned: number;
  tasksCompleted: number;
  totalTasks: number;
  habitsCompleted: number;
  totalHabits: number;
  completedTaskTitles: string[];
  completedHabitTitles: string[];
  missionText: string;
  reviewCompleted: boolean;
  mood: ReviewRating | null;
  energy: ReviewRating | null;
  activeGoalsCount: number;
  completedGoalsCount: number;
  goalAlignmentPercent: number;
  persona: UserPersona;
  mode: UserMode;
  createdAt: string;
  updatedAt: string;
};

export type NexusLocalState = {
  profile: UserProfile;
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
  goalProgressLogs: GoalProgressLog[];
  dailyMission: DailyMission;
  dailyReviews: DailyReview[];
  weeklyPlans: WeeklyPlan[];
  customization: DashboardCustomization;
  recurringTaskTemplates: RecurringTaskTemplate[];
  dayStartCompletedForDate?: string | null;
  dayEndCompletedForDate?: string | null;
  tomorrowFocus?: string;
  dailyHistory: DailyHistory[];
  lastActiveDate: string;
  stats: {
    dayScore: number;
    xp: number;
    streak: number;
  };
  missionOfTheDay: string;
  goalPulse: string;
  updatedAt: string;
};

```

## lib/ui/toast.ts
```ts
export type ToastTone = "success" | "error" | "info";

export type ToastMessage = {
  id: string;
  title: string;
  tone: ToastTone;
};

export function toast(title: string, tone: ToastTone = "success") {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<ToastMessage>("nexus-toast", {
      detail: {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title,
        tone
      }
    })
  );
}

```

# components - Every Component File Listed By File And Exported Names
- `components/analytics/AnalyticsPanel.tsx` - AnalyticsPanel
- `components/analytics/GoalMomentumPanel.tsx` - GoalMomentumPanel
- `components/analytics/ReviewInsightsPanel.tsx` - ReviewInsightsPanel
- `components/archive/WeeklyArchiveCard.tsx` - WeeklyArchiveCard
- `components/archive/WeeklyArchivePanel.tsx` - WeeklyArchivePanel
- `components/command/CommandMenu.tsx` - CommandMenu
- `components/customization/CustomizePanel.tsx` - CustomizePanel
- `components/customization/ThemeSelector.tsx` - ThemeSelector
- `components/customization/WidgetVisibilityPanel.tsx` - WidgetVisibilityPanel
- `components/dashboard/ChartCard.tsx` - ChartCard
- `components/dashboard/CustomizationTrigger.tsx` - CustomizationTrigger
- `components/dashboard/GoalVisualCard.tsx` - GoalVisualCard
- `components/dashboard/HabitVisualCard.tsx` - HabitVisualCard
- `components/dashboard/HeatmapCard.tsx` - HeatmapCard
- `components/dashboard/ProductivityStatCard.tsx` - ProductivityStatCard
- `components/dashboard/TaskProgressVisual.tsx` - TaskProgressVisual
- `components/dashboard/WidgetCard.tsx` - WidgetCard
- `components/day-flow/DayEndPanel.tsx` - DayEndPanel
- `components/day-flow/DayStartPanel.tsx` - DayStartPanel
- `components/goals/GoalForm.tsx` - GoalForm
- `components/goals/GoalItem.tsx` - GoalItem
- `components/goals/GoalPanel.tsx` - GoalPanel
- `components/habits/HabitForm.tsx` - HabitForm
- `components/habits/HabitItem.tsx` - HabitItem
- `components/habits/HabitPanel.tsx` - HabitPanel
- `components/history/DayHistoryCard.tsx` - DayHistoryCard
- `components/history/ProgressTimeline.tsx` - ProgressTimeline
- `components/history/WeeklySummary.tsx` - WeeklySummary
- `components/hud/HudHeader.tsx` - HudHeader
- `components/hud/HudPanel.tsx` - HudPanel
- `components/hud/StatCard.tsx` - StatCard
- `components/layout/AppShell.tsx` - AppShell
- `components/life-areas/LifeAreasPanel.tsx` - LifeAreasPanel
- `components/mission/DailyMissionPanel.tsx` - DailyMissionPanel
- `components/navigation/MainNav.tsx` - MainNav
- `components/navigation/MobileNav.tsx` - MobileNav
- `components/navigation/nav-items.ts` - getVisibleNavItems, NavItem, navItems
- `components/onboarding/ModeSelector.tsx` - ModeSelector
- `components/onboarding/PersonaSelector.tsx` - PersonaSelector
- `components/planning/RecurringHabitsPanel.tsx` - RecurringHabitsPanel
- `components/planning/RecurringTasksPanel.tsx` - RecurringTasksPanel
- `components/planning/WeeklyPlanPanel.tsx` - WeeklyPlanPanel
- `components/planning/WeeklyProgressPanel.tsx` - WeeklyProgressPanel
- `components/review/DailyReviewForm.tsx` - DailyReviewForm
- `components/settings/BackupPanel.tsx` - BackupPanel
- `components/settings/DangerZone.tsx` - DangerZone
- `components/settings/DevToolsPanel.tsx` - DevToolsPanel
- `components/settings/ImportPanel.tsx` - ImportPanel
- `components/settings/PrivacyPanel.tsx` - PrivacyPanel
- `components/settings/ProfileSettingsPanel.tsx` - ProfileSettingsPanel
- `components/settings/SystemInfoPanel.tsx` - SystemInfoPanel
- `components/system/ErrorBoundary.tsx` - ErrorBoundary
- `components/tasks/TaskForm.tsx` - TaskForm
- `components/tasks/TaskItem.tsx` - TaskItem
- `components/tasks/TaskPanel.tsx` - TaskPanel
- `components/ui/EmptyState.tsx` - EmptyState
- `components/ui/Skeleton.tsx` - PageSkeleton, Skeleton
- `components/ui/Toast.tsx` - ToastViewport

# middleware
No `middleware.ts` or `middleware.js` exists.

# .env.example / Environment Variables Used
No `.env.example` file exists.

Environment variables referenced in source:
- `NODE_ENV`

# What Is NOT Yet Built / Missing Or Incomplete
- AI integration is not built.
- Supabase/database integration is not built.
- Login/authentication is not built.
- Payments/Razorpay are not built.
- Cloud sync is not built.
- Multi-agent system is not built.
- Real focus/execution timer is not built; dashboard focus time is a placeholder.
- External production deployment hardening is not complete.
- Full browser visual regression tests are not built.

# Supabase Database Tables
No Supabase integration exists in this project. No Supabase client, schema, migrations, or database table definitions exist locally. Therefore there are no Supabase tables or columns to list.

# Payment Integration
Razorpay: no. No Razorpay package, checkout flow, webhook route, payment API route, key usage, order creation, or subscription logic exists.

# AI Integration
AI: none. No OpenAI/Anthropic/Gemini API integration, no model selection, no prompt pipeline, and no AI route/client exists.

# Storage
The app uses localStorage only. The storage key is `nexus_local_state`.
