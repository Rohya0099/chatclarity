import { HudPanel } from "@/components/hud/HudPanel";
import {
  calculateLifeAreaScores,
  getStrongestLifeArea,
  getWeakestLifeArea
} from "@/lib/life-areas/life-area-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type LifeAreasPanelProps = {
  state: NexusLocalState;
  advanced?: boolean;
};

export function LifeAreasPanel({ state, advanced = false }: LifeAreasPanelProps) {
  const scores = calculateLifeAreaScores({
    goals: state.goals,
    tasks: state.tasks,
    habits: state.habits,
    reviews: state.dailyReviews
  });
  const strongest = getStrongestLifeArea(scores);
  const weakest = getWeakestLifeArea(scores);

  return (
    <HudPanel title={advanced ? "Life Systems Matrix" : "Life Balance"} kicker="Areas">
      {advanced ? (
        <p className="mb-3 text-sm text-slate-400">
          Strongest: {strongest?.lifeArea ?? "None"} / Weakest: {weakest?.lifeArea ?? "None"}
        </p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {scores.map((item) => (
          <div key={item.lifeArea} className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-white">{item.lifeArea}</p>
              <p className="font-bold text-nexus-cyan">{item.score}%</p>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-white/10">
              <div className="h-1.5 rounded-full bg-nexus-cyan" style={{ width: `${item.score}%` }} />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {advanced
                ? `${item.activeGoalCount} active / ${item.completedGoalCount} done / ${item.linkedExecutionRate}% execution`
                : item.score >= 60
                  ? "Strong"
                  : "Build next"}
            </p>
          </div>
        ))}
      </div>
    </HudPanel>
  );
}
