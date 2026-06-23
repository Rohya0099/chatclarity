import { WidgetCard } from "@/components/dashboard/WidgetCard";
import type { Habit } from "@/lib/types/nexus-types";

type HabitVisualCardProps = {
  habits: Habit[];
  compact?: boolean;
};

export function HabitVisualCard({ habits, compact = false }: HabitVisualCardProps) {
  const activeHabits = habits.filter((habit) => habit.active !== false).slice(0, 5);

  return (
    <WidgetCard title="Habit Tracker" subtitle="Rhythm" icon="H" compact={compact}>
      {activeHabits.length ? (
        <div className="space-y-3">
          {activeHabits.map((habit) => (
            <div key={habit.id}>
              <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-semibold text-slate-200">{habit.title}</span>
                <span className={habit.completedToday ? "text-emerald-300" : "text-slate-500"}>
                  {habit.completedToday ? "Done" : "Open"}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-400"
                  style={{ width: habit.completedToday ? "100%" : "16%" }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400">
          Start your first habit to unlock this tracker.
        </p>
      )}
    </WidgetCard>
  );
}
