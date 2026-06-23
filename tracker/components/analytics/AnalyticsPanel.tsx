import { HudPanel } from "@/components/hud/HudPanel";
import { getCurrentWeekArchive } from "@/lib/analytics/weekly-archive";
import {
  calculateLifeAreaScores,
  getStrongestLifeArea,
  getWeakestLifeArea
} from "@/lib/life-areas/life-area-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type AnalyticsPanelProps = {
  state: NexusLocalState;
  advanced?: boolean;
};

export function AnalyticsPanel({ state, advanced = false }: AnalyticsPanelProps) {
  const week = getCurrentWeekArchive(state);
  const taskTotal = state.tasks.length;
  const habitTotal = state.habits.filter((habit) => habit.active !== false).length;
  const taskRate = taskTotal
    ? Math.round((state.tasks.filter((task) => task.completed).length / taskTotal) * 100)
    : 0;
  const habitRate = habitTotal
    ? Math.round((state.habits.filter((habit) => habit.completedToday && habit.active !== false).length / habitTotal) * 100)
    : 0;
  const reviewRate = Math.round((week.reviewsCompleted / 7) * 100);
  const lifeScores = calculateLifeAreaScores({
    goals: state.goals,
    tasks: state.tasks,
    habits: state.habits,
    reviews: state.dailyReviews
  });
  const strongest = getStrongestLifeArea(lifeScores);
  const weakest = getWeakestLifeArea(lifeScores);

  return (
    <HudPanel title={advanced ? "Execution Trend" : "You are improving"} kicker="Analytics">
      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="7 Day Score" value={`${week.averageScore}%`} />
        <Metric label="7 Day Momentum" value={week.totalXp} />
        <Metric label="Tasks" value={`${taskRate}%`} />
        <Metric label="Habits" value={`${habitRate}%`} />
        <Metric label="Reviews" value={`${reviewRate}%`} />
        <Metric label="Strong Area" value={strongest?.lifeArea ?? "None"} />
        <Metric label="Build Next" value={weakest?.lifeArea ?? "None"} />
      </div>
    </HudPanel>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 text-xl font-bold text-white">{value}</p>
    </div>
  );
}
