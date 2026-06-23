"use client";

import type { ActionPlanExecutionSummary } from "@/lib/action-plan/action-plan-tracking";
import type { ActionPlanRecord } from "@/lib/types/nexus-types";

export function ActionPlanProgressCard({
  plan,
  summary,
  onSelect
}: {
  plan: ActionPlanRecord;
  summary: ActionPlanExecutionSummary;
  onSelect: (plan: ActionPlanRecord) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(plan)}
      className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3 text-left transition hover:border-cyan-300/35 hover:bg-white/[0.055]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold text-white">{plan.title}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.12em] text-slate-400">
            {plan.status} / {summary.statusSuggestion}
          </p>
        </div>
        <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-100">
          {summary.successScore}%
        </span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-white/10">
        <div
          className="h-2 rounded-full bg-[linear-gradient(90deg,#22c55e,#38bdf8)]"
          style={{ width: `${summary.successScore}%` }}
        />
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-300">{summary.message}</p>
      <p className="mt-2 text-xs text-slate-400">
        Tasks {summary.completedTaskCount}/{summary.totalTaskCount} / Habits {summary.completedHabitCount}/{summary.totalHabitCount}
      </p>
    </button>
  );
}
