"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DayStartPanel } from "@/components/day-flow/DayStartPanel";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getTodayKey } from "@/lib/history/daily-history";
import { runAITrigger } from "@/lib/ai/triggers/ai-triggers";
import { getWeekStart } from "@/lib/planning/week-utils";
import {
  getNexusState,
  refreshNexusStats,
  saveNexusState
} from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export default function DayStartPage() {
  const router = useRouter();
  const [state, setState] = useState<NexusLocalState | null>(null);
  const todayKey = getTodayKey();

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
  const weeklyPlan = currentState.weeklyPlans.find(
    (plan) => plan.weekStart === getWeekStart()
  );

  function commit(nextState: NexusLocalState) {
    const refreshed = refreshNexusStats(nextState);
    setState(refreshed);
    saveNexusState(refreshed);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="border-b border-cyan-300/15 pb-4">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
            Morning Activation Protocol
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
            Start Today&apos;s Mission
          </h1>
        </header>
        <DayStartPanel
          mission={currentState.dailyMission}
          tasks={currentState.tasks.filter((task) => !task.completed)}
          habits={currentState.habits}
          weeklyPlan={weeklyPlan}
          onSaveMission={(text) =>
            commit({
              ...currentState,
              dailyMission: {
                ...currentState.dailyMission,
                text,
                updatedAt: new Date().toISOString()
              },
              missionOfTheDay: text
            })
          }
          onClearMission={() =>
            commit({
              ...currentState,
              dailyMission: {
                ...currentState.dailyMission,
                text: "",
                updatedAt: new Date().toISOString()
              },
              missionOfTheDay: ""
            })
          }
          onConfirm={() => {
            const next = runAITrigger(
              refreshNexusStats({
                ...currentState,
                dayStartCompletedForDate: todayKey
              }),
              "onDayStartComplete"
            );
            saveNexusState(next);
            router.push("/dashboard");
          }}
        />
      </div>
    </AppShell>
  );
}
