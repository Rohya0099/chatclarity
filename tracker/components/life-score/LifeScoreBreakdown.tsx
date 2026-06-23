import type { LifeScoreBreakdownItem } from "@/lib/life-score/life-score";

export function LifeScoreBreakdown({
  breakdown,
  compact = false
}: {
  breakdown: LifeScoreBreakdownItem[];
  compact?: boolean;
}) {
  return (
    <div className={`grid gap-2 ${compact ? "" : "md:grid-cols-2"}`}>
      {breakdown.map((part) => (
        <div key={part.key} className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <div className="mb-1 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-white">{part.label}</p>
            <p className="text-xs text-cyan-100">
              {part.score}/{part.max}
            </p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,var(--nexus-accent),var(--nexus-secondary))]"
              style={{ width: `${part.percent}%` }}
            />
          </div>
          {!compact ? (
            <p className="mt-2 text-xs leading-5 text-slate-400">{part.message}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
