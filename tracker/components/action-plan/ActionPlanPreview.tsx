"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import type {
  ActionPlanHabitDraft,
  ActionPlanTaskDraft,
  GeneratedActionPlan
} from "@/lib/action-plan/action-plan-engine";
import type { TaskPriority } from "@/lib/types/nexus-types";

type ActionPlanPreviewProps = {
  plan: GeneratedActionPlan;
  onApprove: (plan: GeneratedActionPlan) => void;
  onCancel: () => void;
};

const taskPriorities: TaskPriority[] = ["high", "medium", "low"];

export function ActionPlanPreview({
  plan,
  onApprove,
  onCancel
}: ActionPlanPreviewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(plan);

  function updateTask(index: number, patch: Partial<ActionPlanTaskDraft>) {
    setDraft((current) => ({
      ...current,
      tasks: current.tasks.map((task, taskIndex) =>
        taskIndex === index ? { ...task, ...patch } : task
      )
    }));
  }

  function updateHabit(index: number, patch: Partial<ActionPlanHabitDraft>) {
    setDraft((current) => ({
      ...current,
      habits: current.habits.map((habit, habitIndex) =>
        habitIndex === index ? { ...habit, ...patch } : habit
      )
    }));
  }

  function updatePriority(index: number, value: string) {
    setDraft((current) => ({
      ...current,
      weeklyPlan: {
        ...current.weeklyPlan,
        priorities: current.weeklyPlan.priorities.map((priority, priorityIndex) =>
          priorityIndex === index ? value : priority
        )
      }
    }));
  }

  return (
    <div className="rounded-lg border border-emerald-300/25 bg-emerald-300/[0.055] p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-100">
            Action Plan Preview
          </p>
          {editing ? (
            <input
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
              className="mt-2 w-full rounded-lg border border-emerald-300/20 bg-black/20 px-3 py-2 text-sm font-bold text-white outline-none"
            />
          ) : (
            <h3 className="mt-2 text-lg font-bold text-white">{draft.title}</h3>
          )}
        </div>
        <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs font-bold text-emerald-100">
          Approval required
        </span>
      </div>

      {editing ? (
        <textarea
          value={draft.summary}
          onChange={(event) => setDraft((current) => ({ ...current, summary: event.target.value }))}
          className="mt-3 min-h-20 w-full rounded-lg border border-emerald-300/20 bg-black/20 px-3 py-2 text-sm text-white outline-none"
        />
      ) : (
        <p className="mt-3 text-sm leading-6 text-slate-200">{draft.summary}</p>
      )}

      {draft.feedbackHints.length ? (
        <div className="mt-3 rounded-lg border border-cyan-300/15 bg-cyan-300/[0.05] p-3">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-100">
            Feedback Hint
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-200">{draft.feedbackHints[0]}</p>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <PlanSection title="Tasks">
          {draft.tasks.map((task, index) => (
            <div key={`${task.title}-${index}`} className="rounded-lg border border-white/10 bg-black/10 p-2.5">
              {editing ? (
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <input
                    value={task.title}
                    onChange={(event) => updateTask(index, { title: event.target.value })}
                    className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
                  />
                  <select
                    value={task.priority}
                    onChange={(event) => updateTask(index, { priority: event.target.value as TaskPriority })}
                    className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
                  >
                    {taskPriorities.map((priority) => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="flex items-center justify-between gap-3 text-sm text-slate-200">
                  <span>{task.title}</span>
                  <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-300">
                    {task.priority}
                  </span>
                </p>
              )}
            </div>
          ))}
        </PlanSection>

        <PlanSection title="Habits">
          {draft.habits.map((habit, index) => (
            <div key={`${habit.title}-${index}`} className="rounded-lg border border-white/10 bg-black/10 p-2.5">
              {editing ? (
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <input
                    value={habit.title}
                    onChange={(event) => updateHabit(index, { title: event.target.value })}
                    className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
                  />
                  <select
                    value={habit.recurrence}
                    onChange={(event) => updateHabit(index, { recurrence: event.target.value as "daily" | "weekly" })}
                    className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="daily">daily</option>
                    <option value="weekly">weekly</option>
                  </select>
                </div>
              ) : (
                <p className="flex items-center justify-between gap-3 text-sm text-slate-200">
                  <span>{habit.title}</span>
                  <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-300">
                    {habit.recurrence}
                  </span>
                </p>
              )}
            </div>
          ))}
        </PlanSection>
      </div>

      <PlanSection title="Weekly Plan" className="mt-3">
        {editing ? (
          <div className="grid gap-2">
            <input
              value={draft.weeklyPlan.focus}
              onChange={(event) => setDraft((current) => ({
                ...current,
                weeklyPlan: { ...current.weeklyPlan, focus: event.target.value }
              }))}
              className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
            />
            {draft.weeklyPlan.priorities.map((priority, index) => (
              <input
                key={`${priority}-${index}`}
                value={priority}
                onChange={(event) => updatePriority(index, event.target.value)}
                className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
              />
            ))}
            <textarea
              value={draft.weeklyPlan.notes}
              onChange={(event) => setDraft((current) => ({
                ...current,
                weeklyPlan: { ...current.weeklyPlan, notes: event.target.value }
              }))}
              className="min-h-20 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
            />
          </div>
        ) : (
          <div className="text-sm leading-6 text-slate-200">
            <p className="font-semibold text-white">{draft.weeklyPlan.focus}</p>
            <div className="mt-2 grid gap-1">
              {draft.weeklyPlan.priorities.map((priority) => (
                <p key={priority}>{priority}</p>
              ))}
            </div>
            <p className="mt-2 text-slate-300">{draft.weeklyPlan.notes}</p>
          </div>
        )}
      </PlanSection>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={() => onApprove(draft)} className="hud-button px-5">
          Approve & Add to NEXUS
        </button>
        <button type="button" onClick={() => setEditing((open) => !open)} className="hud-button-compact text-slate-200">
          {editing ? "Preview Plan" : "Edit Plan"}
        </button>
        <button type="button" onClick={onCancel} className="hud-button-compact text-slate-200">
          Cancel
        </button>
      </div>
    </div>
  );
}

function PlanSection({
  title,
  children,
  className = ""
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border border-white/10 bg-white/[0.025] p-3 ${className}`}>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-100">
        {title}
      </p>
      <div className="mt-2 grid gap-2">{children}</div>
    </div>
  );
}
