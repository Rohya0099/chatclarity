"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HudPanel } from "@/components/hud/HudPanel";
import { AppShell } from "@/components/layout/AppShell";
import { LifeScoreBreakdown } from "@/components/life-score/LifeScoreBreakdown";
import { LifeScoreCard } from "@/components/life-score/LifeScoreCard";
import { LifeScoreTrend } from "@/components/life-score/LifeScoreTrend";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import {
  getLastLifeScores,
  getLifeScoreTrend,
  saveTodayLifeScore
} from "@/lib/life-score/life-score-history";
import { getNexusState, saveNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

export default function LifeScorePage() {
  const router = useRouter();
  const [state, setState] = useState<NexusLocalState | null>(null);

  useEffect(() => {
    const storedState = getNexusState();
    if (!storedState?.profile.onboardingCompleted) {
      router.replace("/onboarding");
      return;
    }
    const scoredState = saveTodayLifeScore(storedState);
    setState(scoredState);
    saveNexusState(scoredState);
  }, [router]);

  if (!state) {
    return (
      <AppShell compact>
        <PageSkeleton />
      </AppShell>
    );
  }

  const result = calculateNexusLifeScore(state);
  const isAdvanced = state.profile.mode === "advanced";

  function refreshScore() {
    if (!state) {
      return;
    }
    const nextState = saveTodayLifeScore(state);
    setState(nextState);
    saveNexusState(nextState);
    toast("NEXUS Life Score refreshed");
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              NEXUS Life Score
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              Local Growth Score
            </h1>
          </div>
          <Link href="/dashboard" className="hud-button inline-flex items-center justify-center px-5">
            Dashboard
          </Link>
        </header>

        <LifeScoreCard
          state={state}
          advanced={isAdvanced}
          showBreakdown={false}
          onRefresh={refreshScore}
        />

        <section className="grid gap-3 xl:grid-cols-[1.2fr_0.8fr]">
          <HudPanel title="Score Breakdown" kicker="Weighted Formula">
            <LifeScoreBreakdown breakdown={result.breakdown} />
          </HudPanel>
          <div className="space-y-3">
            <LifeScoreTrend
              history={getLastLifeScores(state, 14)}
              trend={getLifeScoreTrend(state)}
            />
            <HudPanel title="Missing Data" kicker="Honesty Layer">
              {result.missingDataWarnings.length ? (
                <div className="grid gap-2">
                  {result.missingDataWarnings.map((warning) => (
                    <p key={warning} className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-2.5 text-sm text-amber-100">
                      {warning}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-300">Enough local data exists for every score area.</p>
              )}
            </HudPanel>
          </div>
        </section>

        <HudPanel title="How NLS Is Calculated" kicker="Local Only">
          <div className="grid gap-3 md:grid-cols-2">
            {[
              "Task execution: 180",
              "Habit consistency: 180",
              "Goal progress: 160",
              "Daily reviews: 100",
              "Weekly planning: 100",
              "Life areas balance: 120",
              "Rhythm consistency: 80",
              "Learning/mission activity: 80"
            ].map((line) => (
              <p key={line} className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3 text-sm text-slate-200">
                {line}
              </p>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-300">
            Improve it by completing tasks, maintaining active habits, progressing goals,
            writing reviews, planning the week, balancing life areas, protecting rhythm,
            and keeping a clear mission or learning loop.
          </p>
        </HudPanel>
      </div>
    </AppShell>
  );
}
