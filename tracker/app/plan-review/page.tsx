"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionPlanReviewPanel } from "@/components/action-plan/ActionPlanReviewPanel";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getNexusState, saveNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export default function PlanReviewPage() {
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

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              Review-to-Plan Feedback Loop
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              Plan Review
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
              Compare approved action plans against actual execution, capture lessons, and improve future local recommendations.
            </p>
          </div>
          <Link href="/dashboard" className="hud-button inline-flex items-center justify-center px-5">
            Dashboard
          </Link>
        </header>
        <ActionPlanReviewPanel
          state={state}
          onStateChanged={(nextState) => {
            setState(nextState);
            saveNexusState(nextState);
          }}
        />
      </div>
    </AppShell>
  );
}
