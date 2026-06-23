import { WeeklyArchiveCard } from "@/components/archive/WeeklyArchiveCard";
import { HudPanel } from "@/components/hud/HudPanel";
import {
  getCurrentWeekArchive,
  getPastWeeks
} from "@/lib/analytics/weekly-archive";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type WeeklyArchivePanelProps = {
  state: NexusLocalState;
};

export function WeeklyArchivePanel({ state }: WeeklyArchivePanelProps) {
  const current = getCurrentWeekArchive(state);
  const pastWeeks = getPastWeeks(state);

  return (
    <div className="space-y-4">
      <HudPanel title="Current Week" kicker="Archive">
        <WeeklyArchiveCard archive={current} />
      </HudPanel>
      <HudPanel title="Previous Weeks" kicker="Archive">
        {pastWeeks.length > 0 ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {pastWeeks.map((week) => (
              <WeeklyArchiveCard key={week.weekStart} archive={week} />
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3 text-sm text-slate-300">
            No previous weekly history yet.
          </p>
        )}
      </HudPanel>
    </div>
  );
}
