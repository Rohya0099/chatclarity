import type { ReactNode } from "react";

type HudPanelProps = {
  title?: string;
  kicker?: string;
  children: ReactNode;
  className?: string;
};

export function HudPanel({ title, kicker, children, className = "" }: HudPanelProps) {
  return (
    <section className={`hud-panel relative overflow-hidden rounded-lg p-4 sm:p-5 ${className}`}>
      <div className="pointer-events-none absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-nexus-cyan to-transparent opacity-35" />
      {(title || kicker) && (
        <div className="mb-4">
          {kicker ? (
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-nexus-cyan">
              {kicker}
            </p>
          ) : null}
          {title ? (
            <h2 className="mt-1 text-lg font-semibold text-slate-100">{title}</h2>
          ) : null}
        </div>
      )}
      {children}
    </section>
  );
}
