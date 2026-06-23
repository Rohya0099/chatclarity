import { WidgetCard } from "@/components/dashboard/WidgetCard";

type ChartCardProps = {
  title: string;
  subtitle?: string;
  values: number[];
  emptyMessage?: string;
  compact?: boolean;
};

export function ChartCard({
  title,
  subtitle,
  values,
  emptyMessage = "Start using NEXUS to unlock this chart.",
  compact = false
}: ChartCardProps) {
  const hasValues = values.length > 1;
  const points = hasValues
    ? values
        .map((value, index) => {
          const x = values.length === 1 ? 0 : (index / (values.length - 1)) * 100;
          const y = 42 - (Math.max(0, Math.min(100, value)) / 100) * 34;
          return `${x},${y}`;
        })
        .join(" ")
    : "";

  return (
    <WidgetCard title={title} subtitle={subtitle} icon="A" compact={compact}>
      {hasValues ? (
        <svg viewBox="0 0 100 48" role="img" aria-label={title} className="h-28 w-full overflow-visible">
          <defs>
            <linearGradient id="nexus-chart-gradient" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="var(--nexus-accent)" />
              <stop offset="100%" stopColor="var(--nexus-secondary)" />
            </linearGradient>
          </defs>
          {[10, 24, 38].map((y) => (
            <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
          ))}
          <polyline points={points} fill="none" stroke="url(#nexus-chart-gradient)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <div className="grid min-h-28 place-items-center rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center text-sm text-slate-400">
          {emptyMessage}
        </div>
      )}
    </WidgetCard>
  );
}
