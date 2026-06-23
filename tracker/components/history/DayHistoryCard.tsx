import type { DailyHistory } from "@/lib/types/nexus-types";

type DayHistoryCardProps = {
  day: DailyHistory;
  simpleMode?: boolean;
};

function formatShortDate(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });
}

export function DayHistoryCard({
  day,
  simpleMode = false
}: DayHistoryCardProps) {
  const wins = day.tasksCompleted + day.habitsCompleted;

  if (simpleMode) {
    return (
      <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
        <p className="text-base font-bold text-white">
          {formatShortDate(day.date)}: {day.dayScore} score, {wins} wins
        </p>
        <p className="mt-1 text-sm text-slate-400">{day.xpEarned} momentum earned</p>
      </div>
    );
  }

  const taskPercent =
    day.totalTasks > 0 ? Math.round((day.tasksCompleted / day.totalTasks) * 100) : 0;
  const habitPercent =
    day.totalHabits > 0
      ? Math.round((day.habitsCompleted / day.totalHabits) * 100)
      : 0;

  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-nexus-cyan">
            {formatShortDate(day.date)}
          </p>
          <p className="mt-0.5 text-xl font-bold text-white">{day.dayScore}%</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="font-bold text-nexus-cyan">{day.xpEarned} momentum</p>
          <p className="text-sm text-slate-400">
            {day.tasksCompleted} tasks / {day.habitsCompleted} habits
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div>
          <div className="mb-1 flex justify-between text-xs text-slate-400">
            <span>Tasks</span>
            <span>{taskPercent}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10">
            <div
              className="h-1.5 rounded-full bg-nexus-warning"
              style={{ width: `${taskPercent}%` }}
            />
          </div>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs text-slate-400">
            <span>Habits</span>
            <span>{habitPercent}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10">
            <div
              className="h-1.5 rounded-full bg-nexus-success"
              style={{ width: `${habitPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
