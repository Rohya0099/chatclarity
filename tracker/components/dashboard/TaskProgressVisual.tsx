type TaskProgressVisualProps = {
  percent: number;
  completed: number;
  total: number;
};

export function TaskProgressVisual({ percent, completed, total }: TaskProgressVisualProps) {
  const safePercent = Math.max(0, Math.min(100, percent));
  const circumference = 2 * Math.PI * 36;
  const offset = circumference - (safePercent / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 88 88" className="h-24 w-24 shrink-0 rotate-[-90deg]" role="img" aria-label="Task progress">
        <circle cx="44" cy="44" r="36" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle
          cx="44"
          cy="44"
          r="36"
          fill="none"
          stroke="var(--nexus-accent)"
          strokeLinecap="round"
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div>
        <p className="text-3xl font-black text-white">{safePercent}%</p>
        <p className="mt-1 text-sm text-slate-400">
          {completed} of {total} tasks done
        </p>
      </div>
    </div>
  );
}
