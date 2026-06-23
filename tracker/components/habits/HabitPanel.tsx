"use client";

import { HabitForm } from "@/components/habits/HabitForm";
import { HabitItem } from "@/components/habits/HabitItem";
import { HudPanel } from "@/components/hud/HudPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Habit } from "@/lib/types/nexus-types";

type HabitPanelProps = {
  habits: Habit[];
  onAddHabit: (title: string) => void;
  onToggleHabit: (id: string) => void;
  onDeleteHabit: (id: string) => void;
  onToggleHabitActive: (id: string) => void;
  onUpdateHabitTitle?: (id: string, title: string) => void;
  showInactive?: boolean;
  simpleMode?: boolean;
  advanced?: boolean;
};

export function HabitPanel({
  habits,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
  onToggleHabitActive,
  onUpdateHabitTitle,
  showInactive = false,
  simpleMode = false,
  advanced = false
}: HabitPanelProps) {
  const visibleHabits = showInactive
    ? habits
    : habits.filter((habit) => habit.active !== false);

  return (
    <HudPanel title="Habits" kicker="Rhythm">
      <div className="space-y-3">
        <HabitForm onAddHabit={onAddHabit} simpleMode={simpleMode} />

        {visibleHabits.length > 0 ? (
          <div className="space-y-2.5">
            {visibleHabits.map((habit) => (
              <HabitItem
                key={habit.id}
                habit={habit}
                onToggle={onToggleHabit}
                onDelete={onDeleteHabit}
                onToggleActive={onToggleHabitActive}
                onUpdateTitle={onUpdateHabitTitle}
                advanced={advanced}
                simpleMode={simpleMode}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="H"
            title="Start with one daily habit"
            message="Pick something small enough to repeat tomorrow."
            actionLabel="Add first habit"
            onAction={() => document.querySelector<HTMLInputElement>("[data-habit-quick-add]")?.focus()}
          />
        )}
      </div>
    </HudPanel>
  );
}
