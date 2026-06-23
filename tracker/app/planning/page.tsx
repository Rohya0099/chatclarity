"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { RecurringHabitsPanel } from "@/components/planning/RecurringHabitsPanel";
import { RecurringTasksPanel } from "@/components/planning/RecurringTasksPanel";
import { WeeklyPlanPanel } from "@/components/planning/WeeklyPlanPanel";
import { WeeklyProgressPanel } from "@/components/planning/WeeklyProgressPanel";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import {
  getNexusState,
  refreshNexusStats,
  saveNexusState
} from "@/lib/storage/local-storage";
import type { NexusLocalState, WeeklyPlan } from "@/lib/types/nexus-types";

function createCurrentPlan(): WeeklyPlan {
  const now = new Date().toISOString();
  const weekStart = getWeekStart();

  return {
    id: `weekly-plan-${weekStart}`,
    weekStart,
    weekEnd: getWeekEnd(weekStart),
    focus: "",
    priorities: [],
    notes: "",
    plannedTaskIds: [],
    plannedHabitIds: [],
    linkedGoalIds: [],
    createdAt: now,
    updatedAt: now
  };
}

export default function PlanningPage() {
  const router = useRouter();
  const [state, setState] = useState<NexusLocalState | null>(null);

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
  const weekStart = getWeekStart();
  const currentPlan =
    currentState.weeklyPlans.find((plan) => plan.weekStart === weekStart) ??
    createCurrentPlan();

  function commit(nextState: NexusLocalState) {
    const refreshed = refreshNexusStats(nextState);
    setState(refreshed);
    saveNexusState(refreshed);
  }

  function handleSavePlan(plan: WeeklyPlan) {
    const exists = currentState.weeklyPlans.some((item) => item.id === plan.id);
    commit({
      ...currentState,
      weeklyPlans: exists
        ? currentState.weeklyPlans.map((item) => (item.id === plan.id ? plan : item))
        : [plan, ...currentState.weeklyPlans]
    });
  }

  function handleToggleTemplate(id: string) {
    commit({
      ...currentState,
      recurringTaskTemplates: currentState.recurringTaskTemplates.map((template) =>
        template.id === id
          ? { ...template, active: !template.active, updatedAt: new Date().toISOString() }
          : template
      )
    });
  }

  function handleDeleteTemplate(id: string) {
    commit({
      ...currentState,
      recurringTaskTemplates: currentState.recurringTaskTemplates.filter(
        (template) => template.id !== id
      )
    });
  }

  function handleToggleHabitActive(id: string) {
    commit({
      ...currentState,
      habits: currentState.habits.map((habit) =>
        habit.id === id
          ? { ...habit, active: habit.active === false }
          : habit
      )
    });
  }

  function handleDeleteHabit(id: string) {
    commit({
      ...currentState,
      habits: currentState.habits.filter((habit) => habit.id !== id)
    });
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              NEXUS Planning
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              Weekly Planning
            </h1>
          </div>
          <Link href="/dashboard" className="hud-button inline-flex items-center justify-center px-5">
            Dashboard
          </Link>
        </header>
        <WeeklyProgressPanel
          state={currentState}
          advanced={currentState.profile.mode === "advanced"}
        />
        <WeeklyPlanPanel
          plan={currentPlan}
          goals={currentState.goals}
          tasks={currentState.tasks}
          habits={currentState.habits}
          onSavePlan={handleSavePlan}
        />
        <section className="grid gap-3 lg:grid-cols-2">
          <RecurringTasksPanel
            templates={currentState.recurringTaskTemplates}
            onToggleTemplate={handleToggleTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
          <RecurringHabitsPanel
            habits={currentState.habits}
            onToggleHabitActive={handleToggleHabitActive}
            onDeleteHabit={handleDeleteHabit}
          />
        </section>
      </div>
    </AppShell>
  );
}
