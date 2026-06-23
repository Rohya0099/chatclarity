"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FutureGraph } from "@/components/future/FutureGraph";
import { FutureSummary } from "@/components/future/FutureSummary";
import { HudPanel } from "@/components/hud/HudPanel";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import {
  hasEnoughProjectionData,
  projectLifeScoreCurrent,
  projectLifeScoreOptimized,
  type FutureProjectionRange
} from "@/lib/future/future-simulator";
import { getCriticalHabit, sortTasksByPriority } from "@/lib/priority/priority-engine";
import { getNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

const ranges: FutureProjectionRange[] = [7, 30, 90];

export default function FuturePage() {
  const router = useRouter();
  const [state, setState] = useState<NexusLocalState | null>(null);
  const [days, setDays] = useState<FutureProjectionRange>(30);

  useEffect(() => {
    const storedState = getNexusState();
    if (!storedState?.profile.onboardingCompleted) {
      router.replace("/onboarding");
      return;
    }
    setState(storedState);
  }, [router]);

  const currentPath = useMemo(
    () => (state ? projectLifeScoreCurrent(state, days) : []),
    [days, state]
  );
  const optimizedPath = useMemo(
    () => (state ? projectLifeScoreOptimized(state, days) : []),
    [days, state]
  );

  if (!state) {
    return (
      <AppShell compact>
        <PageSkeleton />
      </AppShell>
    );
  }

  const topTasks = sortTasksByPriority(
    state.tasks.filter((task) => !task.completed),
    state
  ).slice(0, 3);
  const criticalHabit = getCriticalHabit(state);

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              Future Self
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              Who You Are Becoming
            </h1>
          </div>
          <Link href="/dashboard" className="hud-button inline-flex items-center justify-center px-5">
            Dashboard
          </Link>
        </header>

        {!hasEnoughProjectionData(state) ? (
          <HudPanel title="Future Signal Forming" kicker="More Daily Rhythm Needed">
            <p className="text-slate-300">
              Keep using NEXUS for a few days so your future path has enough signal.
            </p>
          </HudPanel>
        ) : (
          <>
            <HudPanel title="Time Horizon" kicker="Future Path">
              <div className="flex flex-wrap gap-2">
                {ranges.map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => setDays(range)}
                    className={`hud-button-compact ${days === range ? "border-nexus-cyan text-nexus-cyan" : "text-slate-200"}`}
                  >
                    {range} days
                  </button>
                ))}
              </div>
            </HudPanel>
            <FutureGraph currentPath={currentPath} optimizedPath={optimizedPath} />
            <FutureSummary
              currentPath={currentPath}
              optimizedPath={optimizedPath}
              days={days}
              state={state}
            />
            <HudPanel title="How To Become That Self" kicker="Daily Rhythm">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
                  <p className="font-bold text-white">Complete top 3 tasks</p>
                  <div className="mt-2 grid gap-1.5 text-sm text-slate-300">
                    {topTasks.length ? topTasks.map((task) => <p key={task.id}>{task.title}</p>) : <p>No open tasks yet.</p>}
                  </div>
                </div>
                <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
                  <p className="font-bold text-white">Protect the key habit</p>
                  <p className="mt-2 text-sm text-slate-300">
                    {criticalHabit ? criticalHabit.title : "No active habit signal yet."}
                  </p>
                </div>
                <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
                  <p className="font-bold text-white">Use guidance gently</p>
                  <p className="mt-2 text-sm text-slate-300">
                    Review local insights, complete one action, and close the loop with a quiet daily review.
                  </p>
                </div>
              </div>
            </HudPanel>
          </>
        )}
      </div>
    </AppShell>
  );
}
