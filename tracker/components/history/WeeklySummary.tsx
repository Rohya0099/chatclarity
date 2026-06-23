import { HudPanel } from "@/components/hud/HudPanel";
import { calculateWeeklySummary } from "@/lib/history/daily-history";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type WeeklySummaryProps = {
  state: NexusLocalState;
  advanced?: boolean;
};

function dayLabel(dateKey: string | undefined): string {
  if (!dateKey) {
    return "Not enough data";
  }

  const date = new Date(`${dateKey}T00:00:00`);

  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

export function WeeklySummary({
  state,
  advanced = false
}: WeeklySummaryProps) {
  const summary = calculateWeeklySummary(state);
  const title = advanced ? "Weekly Performance Matrix" : "This week you are doing well";
  const bestLabel = advanced ? "Peak Execution Day" : "Best day";
  const weakLabel = advanced ? "Lowest Output Day" : "Needs improvement";

  return (
    <HudPanel title={title} kicker="Weekly Summary">
      <div className={`grid gap-3 ${advanced ? "md:grid-cols-3" : "sm:grid-cols-2"}`}>
        <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Average Score</p>
          <p className="mt-1 text-2xl font-bold text-nexus-cyan">
            {summary.averageDayScore}%
          </p>
        </div>
        <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Weekly Momentum</p>
          <p className="mt-1 text-2xl font-bold text-nexus-cyan">
            {summary.totalXpEarned}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Completed Work</p>
          <p className="mt-1 text-xl font-bold text-white">
            {summary.totalCompletedTasks} tasks
          </p>
          <p className="text-sm text-slate-400">
            {summary.totalCompletedHabits} habits
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-nexus-success/25 bg-emerald-300/5 p-3">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-nexus-success">
            {bestLabel}
          </p>
          <p className="mt-1 text-base font-bold text-white">
            {dayLabel(summary.bestDay?.date)}
          </p>
          <p className="text-sm text-slate-400">
            {summary.bestDay ? `${summary.bestDay.dayScore}% score` : "Build your first day"}
          </p>
        </div>
        <div className="rounded-lg border border-nexus-warning/25 bg-yellow-300/5 p-3">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-nexus-warning">
            {weakLabel}
          </p>
          <p className="mt-1 text-base font-bold text-white">
            {dayLabel(summary.weakestDay?.date)}
          </p>
          <p className="text-sm text-slate-400">
            {summary.weakestDay
              ? `${summary.weakestDay.dayScore}% score`
              : "No weak day yet"}
          </p>
        </div>
      </div>
    </HudPanel>
  );
}
