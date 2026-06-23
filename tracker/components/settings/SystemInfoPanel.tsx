import { HudPanel } from "@/components/hud/HudPanel";
import {
  APP_VERSION,
  formatBytes,
  getStateCounts,
  isBackupRecommended
} from "@/lib/settings/settings-utils";
import { NEXUS_STORAGE_KEY } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type SystemInfoPanelProps = {
  state: NexusLocalState;
  localDataSize: number;
};

export function SystemInfoPanel({ state, localDataSize }: SystemInfoPanelProps) {
  const counts = getStateCounts(state);
  const backupRecommended = isBackupRecommended(state, localDataSize);
  const info = {
    version: APP_VERSION,
    storageKey: NEXUS_STORAGE_KEY,
    localDataSize: formatBytes(localDataSize),
    persona: state.profile.persona,
    mode: state.profile.mode,
    lastActiveDate: state.lastActiveDate,
    ...counts,
    backupRecommended: backupRecommended ? "Yes" : "No"
  };

  return (
    <HudPanel title="System Info" kicker="Local Data Core">
      <div className="grid gap-3 md:grid-cols-2">
        {Object.entries(info).map(([label, value]) => (
          <div key={label} className="rounded-lg border border-cyan-300/15 p-3">
            <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
            <p className="mt-1 break-all text-sm font-bold text-white">{value}</p>
          </div>
        ))}
      </div>
    </HudPanel>
  );
}
