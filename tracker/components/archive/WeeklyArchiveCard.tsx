import { getWeekRangeLabel } from "@/lib/planning/week-utils";
import type { WeeklyArchive } from "@/lib/analytics/weekly-archive";

type WeeklyArchiveCardProps = {
  archive: WeeklyArchive;
};

export function WeeklyArchiveCard({ archive }: WeeklyArchiveCardProps) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-nexus-cyan">
        {getWeekRangeLabel(archive.weekStart, archive.weekEnd)}
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Metric label="Average" value={`${archive.averageScore}%`} />
        <Metric label="Momentum" value={archive.totalXp} />
        <Metric label="Tasks" value={archive.totalTasksCompleted} />
        <Metric label="Habits" value={archive.totalHabitsCompleted} />
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Reviews: {archive.reviewsCompleted} / Best: {archive.bestDay?.date ?? "n/a"} / Weakest: {archive.weakestDay?.date ?? "n/a"}
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-cyan-300/10 p-2.5">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
    </div>
  );
}
