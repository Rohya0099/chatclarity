"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DayEndPanel } from "@/components/day-flow/DayEndPanel";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getTodayKey } from "@/lib/history/daily-history";
import { runAITrigger } from "@/lib/ai/triggers/ai-triggers";
import {
  getNexusState,
  refreshNexusStats,
  saveNexusState
} from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export default function DayEndPage() {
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
            Evening Shutdown Protocol
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
            End Today Well
          </h1>
        </header>
        <DayEndPanel
          state={currentState}
          completedTasks={currentState.tasks.filter((task) => task.completed)}
          completedHabits={currentState.habits.filter((habit) => habit.completedToday)}
          onSaveTomorrowFocus={(focus) =>
            commit({
              ...currentState,
              tomorrowFocus: focus
            })
          }
          onComplete={() => {
            const next = runAITrigger(
              refreshNexusStats({
                ...currentState,
                dayEndCompletedForDate: todayKey
              }),
              "onDayEndComplete"
            );
            saveNexusState(next);
            router.push("/dashboard");
          }}
        />
      </div>
    </AppShell>
  );
}
