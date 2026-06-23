import { HudPanel } from "@/components/hud/HudPanel";
import { calculateWeeklyProgress } from "@/lib/planning/weekly-progress";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type WeeklyProgressPanelProps = {
  state: NexusLocalState;
  advanced?: boolean;
};

export function WeeklyProgressPanel({ state, advanced = false }: WeeklyProgressPanelProps) {
  const progress = calculateWeeklyProgress(state);

  return (
    <HudPanel
      title={advanced ? "Weekly Strategy Matrix" : "This Week"}
      kicker="Progress"
    >
      <div className={`grid gap-3 ${advanced ? "md:grid-cols-3" : "sm:grid-cols-2"}`}>
        <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Average Score</p>
          <p className="mt-1 text-2xl font-bold text-nexus-cyan">
            {progress.averageDayScore}%
          </p>
        </div>
        <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Week Momentum</p>
          <p className="mt-1 text-2xl font-bold text-nexus-cyan">
            {progress.xpEarned}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-400">Completed</p>
          <p className="mt-1 text-lg font-bold text-white">
            {progress.tasksCompleted} tasks
          </p>
          <p className="text-sm text-slate-400">
            {progress.habitsCompleted} habits
          </p>
        </div>
      </div>
      {advanced ? (
        <p className="mt-3 text-xs text-slate-400">
          {progress.linkedGoalsCount} linked goals / {progress.priorityCompletionEstimate}% priority estimate
        </p>
      ) : null}
    </HudPanel>
  );
}
