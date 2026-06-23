import type { ReactNode } from "react";

type WidgetCardProps = {
  title: string;
  subtitle?: string;
  icon?: string;
  children: ReactNode;
  className?: string;
  compact?: boolean;
};

export function WidgetCard({
  title,
  subtitle,
  icon,
  children,
  className = "",
  compact = false
}: WidgetCardProps) {
  return (
    <section className={`nexus-card ${compact ? "p-4" : "p-5"} ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[color:var(--nexus-accent)]">
            {subtitle}
          </p>
          <h2 className="mt-1 text-base font-bold text-slate-100">{title}</h2>
        </div>
        {icon ? (
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.035] text-sm font-black text-[color:var(--nexus-accent)]">
            {icon}
          </span>
        ) : null}
      </div>
      {children}
    </section>
  );
}
