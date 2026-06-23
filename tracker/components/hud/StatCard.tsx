type StatCardProps = {
  label: string;
  value: string | number;
  tone?: "cyan" | "success" | "warning" | "danger";
  helper?: string;
};

const toneClasses = {
  cyan: "text-nexus-cyan shadow-[0_0_24px_rgba(0,212,255,0.18)]",
  success: "text-nexus-success shadow-[0_0_24px_rgba(0,255,156,0.14)]",
  warning: "text-nexus-warning shadow-[0_0_24px_rgba(255,184,0,0.14)]",
  danger: "text-nexus-danger shadow-[0_0_24px_rgba(255,68,68,0.14)]"
};

export function StatCard({ label, value, tone = "cyan", helper }: StatCardProps) {
  return (
    <div className="hud-panel rounded-lg p-3.5 sm:p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">{label}</p>
      <p className={`mt-1.5 text-2xl font-bold leading-none ${toneClasses[tone]}`}>{value}</p>
      {helper ? <p className="mt-1.5 text-xs leading-5 text-slate-400">{helper}</p> : null}
    </div>
  );
}
