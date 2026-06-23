"use client";

import { HudPanel } from "@/components/hud/HudPanel";
import type { Habit } from "@/lib/types/nexus-types";

type RecurringHabitsPanelProps = {
  habits: Habit[];
  onToggleHabitActive: (id: string) => void;
  onDeleteHabit: (id: string) => void;
};

export function RecurringHabitsPanel({
  habits,
  onToggleHabitActive,
  onDeleteHabit
}: RecurringHabitsPanelProps) {
  return (
    <HudPanel title="Recurring Habits" kicker="Management">
      <div className="space-y-3">
        {habits.length > 0 ? (
          habits.map((habit) => (
            <div
              key={habit.id}
              className="flex flex-col gap-3 rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-bold text-white">{habit.title}</p>
                <p className="text-sm text-slate-400">
                  {habit.recurrence ?? "daily"} / {habit.active === false ? "inactive" : "active"}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onToggleHabitActive(habit.id)}
                  className="rounded-lg border border-cyan-300/25 px-3 py-2 text-sm font-bold text-slate-200"
                >
                  {habit.active === false ? "Enable" : "Disable"}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteHabit(habit.id)}
                  className="rounded-lg border border-red-400/30 px-3 py-2 text-sm font-bold text-red-200"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4 text-slate-300">
            No habits yet.
          </p>
        )}
      </div>
    </HudPanel>
  );
}
