import { WidgetCard } from "@/components/dashboard/WidgetCard";

type ProductivityStatCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
  helper?: string;
  icon?: string;
  progress?: number;
  compact?: boolean;
};

export function ProductivityStatCard({
  title,
  value,
  subtitle,
  helper,
  icon,
  progress,
  compact = false
}: ProductivityStatCardProps) {
  const safeProgress = Math.max(0, Math.min(100, progress ?? 0));

  return (
    <WidgetCard title={title} subtitle={subtitle} icon={icon} compact={compact}>
      <p className="text-2xl font-black leading-none text-white">{value}</p>
      {helper ? <p className="mt-2 text-xs leading-5 text-slate-400">{helper}</p> : null}
      {typeof progress === "number" ? (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,var(--nexus-accent),var(--nexus-secondary))]"
            style={{ width: `${safeProgress}%` }}
          />
        </div>
      ) : null}
    </WidgetCard>
  );
}
