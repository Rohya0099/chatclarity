"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HudPanel } from "@/components/hud/HudPanel";
import { AppShell } from "@/components/layout/AppShell";
import { DailyReviewForm } from "@/components/review/DailyReviewForm";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getTodayKey } from "@/lib/history/daily-history";
import { runAITrigger } from "@/lib/ai/triggers/ai-triggers";
import {
  getNexusState,
  refreshNexusStats,
  saveNexusState
} from "@/lib/storage/local-storage";
import type { DailyReview, NexusLocalState } from "@/lib/types/nexus-types";

export default function ReviewPage() {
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

  const todayReview =
    state.dailyReviews.find((review) => review.date === todayKey) ?? null;
  const currentState = state;

  function handleSaveReview(
    reviewInput: Omit<DailyReview, "createdAt" | "updatedAt">
  ) {
    const now = new Date().toISOString();
    const existingReview = currentState.dailyReviews.find(
      (review) => review.date === reviewInput.date
    );

    const review: DailyReview = {
      ...reviewInput,
      createdAt: existingReview?.createdAt ?? now,
      updatedAt: now
    };
    const nextState = runAITrigger(
      refreshNexusStats({
        ...currentState,
        dailyReviews: existingReview
          ? currentState.dailyReviews.map((item) =>
              item.date === review.date ? review : item
            )
          : [review, ...currentState.dailyReviews]
      }),
      "onReviewSubmit"
    );

    setState(nextState);
    saveNexusState(nextState);
    router.push("/dashboard");
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              NEXUS Review
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              End-of-day reflection
            </h1>
            <p className="mt-3 text-slate-300">
              Save what happened today and give tomorrow a clearer start.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="hud-button-compact inline-flex items-center justify-center text-center"
          >
            Back to Dashboard
          </Link>
        </header>

        <HudPanel title="Daily Review" kicker={todayKey}>
          <DailyReviewForm
            review={todayReview}
            onSaveReview={handleSaveReview}
            todayKey={todayKey}
          />
        </HudPanel>
      </div>
    </AppShell>
  );
}
