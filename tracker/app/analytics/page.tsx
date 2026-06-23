"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

const AnalyticsPanel = dynamic(() =>
  import("@/components/analytics/AnalyticsPanel").then((mod) => mod.AnalyticsPanel)
);
const GoalMomentumPanel = dynamic(() =>
  import("@/components/analytics/GoalMomentumPanel").then((mod) => mod.GoalMomentumPanel)
);
const ReviewInsightsPanel = dynamic(() =>
  import("@/components/analytics/ReviewInsightsPanel").then((mod) => mod.ReviewInsightsPanel)
);
const LifeAreasPanel = dynamic(() =>
  import("@/components/life-areas/LifeAreasPanel").then((mod) => mod.LifeAreasPanel)
);

export default function AnalyticsPage() {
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

  const isAdvanced = state.profile.mode === "advanced";

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              NEXUS Analytics
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              {isAdvanced ? "Execution Analytics" : "Your Progress"}
            </h1>
          </div>
          <Link href="/dashboard" className="hud-button inline-flex items-center justify-center px-5">
            Dashboard
          </Link>
        </header>
        <AnalyticsPanel state={state} advanced={isAdvanced} />
        <section className="grid gap-3 xl:grid-cols-2">
          <LifeAreasPanel state={state} advanced={isAdvanced} />
          <GoalMomentumPanel state={state} advanced={isAdvanced} />
        </section>
        <ReviewInsightsPanel reviews={state.dailyReviews} advanced={isAdvanced} />
      </div>
    </AppShell>
  );
}
