import { HudPanel } from "@/components/hud/HudPanel";
import { getGoalMomentum } from "@/lib/goals/goal-history";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type GoalMomentumPanelProps = {
  state: NexusLocalState;
  advanced?: boolean;
};

export function GoalMomentumPanel({ state, advanced = false }: GoalMomentumPanelProps) {
  const momentum = getGoalMomentum(state.goals, state.goalProgressLogs);

  return (
    <HudPanel title={advanced ? "Goal Momentum" : "Goals"} kicker="Progress">
      {momentum.length > 0 ? (
        <div className="space-y-2.5">
          {momentum.slice(0, 5).map((item) => (
            <div key={item.goal.id} className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-white">{item.goal.title}</p>
                <p className="text-sm font-bold text-nexus-cyan">{item.status}</p>
              </div>
              <p className="mt-1 text-sm text-slate-400">{item.goal.progress}% complete</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-slate-300">Add goals to see momentum.</p>
      )}
    </HudPanel>
  );
}
