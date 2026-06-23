import { DayHistoryCard } from "@/components/history/DayHistoryCard";
import { HudPanel } from "@/components/hud/HudPanel";
import { getLastSevenDays } from "@/lib/history/daily-history";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type ProgressTimelineProps = {
  state: NexusLocalState;
  simpleMode?: boolean;
};

export function ProgressTimeline({
  state,
  simpleMode = false
}: ProgressTimelineProps) {
  const days = getLastSevenDays(state);

  return (
    <HudPanel title="Progress Timeline" kicker="Last 7 Days">
      {days.length > 0 ? (
        <div className={`grid gap-3 ${simpleMode ? "" : "xl:grid-cols-2"}`}>
          {days.map((day) => (
            <DayHistoryCard
              key={day.date}
              day={day}
              simpleMode={simpleMode}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3 text-sm text-slate-300">
          Your first progress record starts today.
        </div>
      )}
    </HudPanel>
  );
}
