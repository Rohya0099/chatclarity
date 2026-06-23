"use client";

import { FormEvent, useMemo, useState } from "react";
import { ActionPlanProgressCard } from "@/components/action-plan/ActionPlanProgressCard";
import {
  getActiveActionPlans,
  getCompletedActionPlans,
  getPlanExecutionSummary
} from "@/lib/action-plan/action-plan-tracking";
import { getTodayKey } from "@/lib/history/daily-history";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { ActionPlanRecord, NexusLocalState, PlanReview } from "@/lib/types/nexus-types";

type ReviewResult = PlanReview["result"];

function createLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ActionPlanReviewPanel({
  state,
  onStateChanged
}: {
  state: NexusLocalState;
  onStateChanged: (state: NexusLocalState) => void;
}) {
  const activePlans = getActiveActionPlans(state);
  const completedPlans = getCompletedActionPlans(state);
  const [selectedPlan, setSelectedPlan] = useState<ActionPlanRecord | null>(activePlans[0] ?? completedPlans[0] ?? null);
  const [result, setResult] = useState<ReviewResult>("partially_worked");
  const [lesson, setLesson] = useState("");
  const [blocked, setBlocked] = useState("");
  const [helped, setHelped] = useState("");
  const selectedSummary = useMemo(
    () => selectedPlan ? getPlanExecutionSummary(selectedPlan, state) : null,
    [selectedPlan, state]
  );
  const plans = [...activePlans, ...completedPlans.filter((plan) => !activePlans.some((active) => active.id === plan.id))];

  function updatePlanStatus(planId: string, status: ActionPlanRecord["status"], reviewId?: string, lessons?: string[]) {
    const nextState: NexusLocalState = {
      ...state,
      actionPlans: (state.actionPlans ?? []).map((plan) => {
        if (plan.id !== planId) return plan;
        const summary = getPlanExecutionSummary(plan, state);
        return {
          ...plan,
          status,
          reviewId: reviewId ?? plan.reviewId,
          lessons: lessons ?? plan.lessons ?? [],
          successScore: summary.successScore,
          completedTaskCount: summary.completedTaskCount,
          totalTaskCount: summary.totalTaskCount,
          completedHabitCount: summary.completedHabitCount,
          totalHabitCount: summary.totalHabitCount
        };
      }),
      updatedAt: new Date().toISOString()
    };
    onStateChanged(nextState);
    setSelectedPlan(nextState.actionPlans?.find((plan) => plan.id === planId) ?? null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPlan) return;

    const safeLesson = sanitizeMultilineUserText(lesson).slice(0, 360);
    if (!safeLesson) return;

    const review: PlanReview = {
      id: createLocalId("plan-review"),
      planId: selectedPlan.id,
      date: getTodayKey(),
      result,
      lesson: safeLesson,
      whatBlockedYou: sanitizeMultilineUserText(blocked).slice(0, 240) || undefined,
      whatHelped: sanitizeMultilineUserText(helped).slice(0, 240) || undefined,
      createdAt: new Date().toISOString()
    };
    const nextStatus = result === "worked"
      ? "completed"
      : result === "did_not_work"
        ? "abandoned"
        : "active";
    const nextState: NexusLocalState = {
      ...state,
      planReviews: [review, ...(state.planReviews ?? [])].slice(0, 50),
      actionPlans: (state.actionPlans ?? []).map((plan) => {
        if (plan.id !== selectedPlan.id) return plan;
        const summary = getPlanExecutionSummary(plan, state);
        return {
          ...plan,
          status: nextStatus,
          reviewId: review.id,
          lessons: [safeLesson, ...(plan.lessons ?? [])].slice(0, 6),
          successScore: summary.successScore,
          completedTaskCount: summary.completedTaskCount,
          totalTaskCount: summary.totalTaskCount,
          completedHabitCount: summary.completedHabitCount,
          totalHabitCount: summary.totalHabitCount
        };
      }),
      updatedAt: new Date().toISOString()
    };

    onStateChanged(nextState);
    setSelectedPlan(nextState.actionPlans?.find((plan) => plan.id === selectedPlan.id) ?? null);
    setLesson("");
    setBlocked("");
    setHelped("");
  }

  if (!plans.length) {
    return (
      <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4">
        <p className="font-bold text-white">No action plans yet.</p>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Generate a plan from the Decision Engine, approve it, then return here to review execution.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="grid content-start gap-3">
        {plans.map((plan) => (
          <ActionPlanProgressCard
            key={plan.id}
            plan={plan}
            summary={getPlanExecutionSummary(plan, state)}
            onSelect={setSelectedPlan}
          />
        ))}
      </section>

      <section className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4">
        {selectedPlan && selectedSummary ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
              Plan Review
            </p>
            <h2 className="mt-2 text-xl font-bold text-white">{selectedPlan.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">{selectedSummary.message}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => updatePlanStatus(selectedPlan.id, "completed")}
                className="hud-button-compact text-slate-200"
              >
                Mark Completed
              </button>
              <button
                type="button"
                onClick={() => updatePlanStatus(selectedPlan.id, "abandoned")}
                className="hud-button-compact text-slate-200"
              >
                Mark Abandoned
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 grid gap-3">
              <select
                value={result}
                onChange={(event) => setResult(event.target.value as ReviewResult)}
                className="rounded-lg border border-cyan-300/20 bg-black/20 px-3 py-2 text-sm text-white outline-none"
              >
                <option value="worked">worked</option>
                <option value="partially_worked">partially worked</option>
                <option value="did_not_work">did not work</option>
              </select>
              <textarea
                value={lesson}
                onChange={(event) => setLesson(event.target.value)}
                placeholder="What did this plan teach you?"
                className="min-h-24 rounded-lg border border-cyan-300/20 bg-black/20 px-3 py-2 text-sm text-white outline-none"
              />
              <textarea
                value={blocked}
                onChange={(event) => setBlocked(event.target.value)}
                placeholder="What blocked you?"
                className="min-h-20 rounded-lg border border-cyan-300/20 bg-black/20 px-3 py-2 text-sm text-white outline-none"
              />
              <textarea
                value={helped}
                onChange={(event) => setHelped(event.target.value)}
                placeholder="What helped?"
                className="min-h-20 rounded-lg border border-cyan-300/20 bg-black/20 px-3 py-2 text-sm text-white outline-none"
              />
              <button type="submit" className="hud-button px-5">
                Save Review
              </button>
            </form>
          </>
        ) : null}
      </section>
    </div>
  );
}
