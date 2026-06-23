import { WidgetCard } from "@/components/dashboard/WidgetCard";
import type { DailyHistory } from "@/lib/types/nexus-types";

type HeatmapCardProps = {
  history: DailyHistory[];
  compact?: boolean;
};

export function HeatmapCard({ history, compact = false }: HeatmapCardProps) {
  const days = history.slice(-28);

  return (
    <WidgetCard title="Weekly Heatmap" subtitle="Consistency" icon="W" compact={compact}>
      {days.length ? (
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((day) => (
            <div
              key={day.id}
              title={`${day.date}: ${day.dayScore}%`}
              className="aspect-square rounded-md border border-white/5"
              style={{
                background:
                  day.dayScore >= 70
                    ? "color-mix(in srgb, var(--nexus-accent) 70%, transparent)"
                    : day.dayScore >= 35
                      ? "rgba(251, 191, 36, 0.45)"
                      : "rgba(255,255,255,0.07)"
              }}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-400">
          Start using NEXUS to unlock this chart.
        </p>
      )}
    </WidgetCard>
  );
}
