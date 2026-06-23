"use client";

import { FormEvent, useMemo, useState } from "react";
import { HudPanel } from "@/components/hud/HudPanel";
import { getWeekRangeLabel } from "@/lib/planning/week-utils";
import {
  sanitizeMultilineUserText,
  sanitizeUserText
} from "@/lib/security/sanitize";
import type { Goal, Habit, Task, WeeklyPlan } from "@/lib/types/nexus-types";

type WeeklyPlanPanelProps = {
  plan: WeeklyPlan;
  goals: Goal[];
  tasks: Task[];
  habits: Habit[];
  onSavePlan: (plan: WeeklyPlan) => void;
};

export function WeeklyPlanPanel({
  plan,
  goals,
  tasks,
  habits,
  onSavePlan
}: WeeklyPlanPanelProps) {
  const [focus, setFocus] = useState(plan.focus);
  const [priorities, setPriorities] = useState<string[]>([
    plan.priorities[0] ?? "",
    plan.priorities[1] ?? "",
    plan.priorities[2] ?? ""
  ]);
  const [notes, setNotes] = useState(plan.notes);
  const [linkedGoalIds, setLinkedGoalIds] = useState<string[]>(plan.linkedGoalIds);
  const [plannedTaskIds, setPlannedTaskIds] = useState<string[]>(plan.plannedTaskIds);
  const [plannedHabitIds, setPlannedHabitIds] = useState<string[]>(plan.plannedHabitIds);
  const range = useMemo(
    () => getWeekRangeLabel(plan.weekStart, plan.weekEnd),
    [plan.weekStart, plan.weekEnd]
  );

  function toggleValue(values: string[], value: string): string[] {
    return values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = new Date().toISOString();

    onSavePlan({
      ...plan,
      focus: sanitizeMultilineUserText(focus),
      priorities: priorities.map((item) => sanitizeUserText(item)).filter(Boolean).slice(0, 3),
      notes: sanitizeMultilineUserText(notes),
      linkedGoalIds,
      plannedTaskIds,
      plannedHabitIds,
      updatedAt: now
    });
  }

  return (
    <HudPanel title="Weekly Plan" kicker={range}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-300">
            Weekly focus
          </span>
          <input
            value={focus}
            onChange={(event) => setFocus(event.target.value)}
            className="h-10 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-nexus-cyan"
          />
        </label>
        <div className="grid gap-3 md:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <input
              key={index}
              value={priorities[index]}
              onChange={(event) => {
                const next = [...priorities];
                next[index] = event.target.value;
                setPriorities(next);
              }}
              placeholder={`Priority ${index + 1}`}
              className="h-10 rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-nexus-cyan"
            />
          ))}
        </div>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Weekly notes"
          className="min-h-20 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
        />
        <Checklist
          title="Linked goals"
          items={goals}
          selected={linkedGoalIds}
          onToggle={(id) => setLinkedGoalIds(toggleValue(linkedGoalIds, id))}
        />
        <Checklist
          title="Planned tasks"
          items={tasks}
          selected={plannedTaskIds}
          onToggle={(id) => setPlannedTaskIds(toggleValue(plannedTaskIds, id))}
        />
        <Checklist
          title="Planned habits"
          items={habits.filter((habit) => habit.active !== false)}
          selected={plannedHabitIds}
          onToggle={(id) => setPlannedHabitIds(toggleValue(plannedHabitIds, id))}
        />
        <button type="submit" className="hud-button px-5">
          Save Weekly Plan
        </button>
      </form>
    </HudPanel>
  );
}

function Checklist({
  title,
  items,
  selected,
  onToggle
}: {
  title: string;
  items: Array<{ id: string; title: string }>;
  selected: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-300">{title}</p>
      <div className="grid gap-2 md:grid-cols-2">
        {items.length > 0 ? (
          items.map((item) => (
            <label
              key={item.id}
              className="flex items-center gap-2.5 rounded-lg border border-cyan-300/15 bg-white/[0.03] p-2.5 text-sm text-slate-200"
            >
              <input
                type="checkbox"
                checked={selected.includes(item.id)}
                onChange={() => onToggle(item.id)}
              />
              {item.title}
            </label>
          ))
        ) : (
          <p className="text-sm text-slate-400">Nothing to link yet.</p>
        )}
      </div>
    </div>
  );
}
