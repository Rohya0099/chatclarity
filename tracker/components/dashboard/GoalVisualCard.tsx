import { WidgetCard } from "@/components/dashboard/WidgetCard";
import type { Goal } from "@/lib/types/nexus-types";

type GoalVisualCardProps = {
  goals: Goal[];
  compact?: boolean;
};

export function GoalVisualCard({ goals, compact = false }: GoalVisualCardProps) {
  const visibleGoals = goals.slice(0, 4);

  return (
    <WidgetCard title="Goal Progress" subtitle="Direction" icon="G" compact={compact}>
      {visibleGoals.length ? (
        <div className="space-y-3">
          {visibleGoals.map((goal) => (
            <div key={goal.id}>
              <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-semibold text-slate-200">{goal.title}</span>
                <span className="text-[color:var(--nexus-accent)]">{goal.progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,var(--nexus-accent),var(--nexus-secondary))]"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400">
          Create your first goal to unlock goal progress.
        </p>
      )}
    </WidgetCard>
  );
}
