import type { LifeScoreHistoryRecord } from "@/lib/types/nexus-types";

export function LifeScoreTrend({
  history,
  trend
}: {
  history: LifeScoreHistoryRecord[];
  trend: "up" | "down" | "flat" | "new";
}) {
  const label =
    trend === "up"
      ? "Improving"
      : trend === "down"
        ? "Build momentum"
        : trend === "flat"
          ? "Stable"
          : "New signal";
  const values = history.slice(-7);

  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-white">Trend</p>
        <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-200">
          {label}
        </span>
      </div>
      <div className="mt-3 flex h-20 items-end gap-1.5">
        {values.length ? (
          values.map((record) => (
            <div
              key={record.id}
              title={`${record.date}: ${record.score}`}
              className="min-h-2 flex-1 rounded-t bg-nexus-cyan/70"
              style={{ height: `${Math.max(4, (record.score / 1000) * 100)}%` }}
            />
          ))
        ) : (
          <p className="self-center text-sm text-slate-400">Not enough data yet.</p>
        )}
      </div>
    </div>
  );
}
