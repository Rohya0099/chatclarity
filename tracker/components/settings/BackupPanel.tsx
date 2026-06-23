"use client";

import { HudPanel } from "@/components/hud/HudPanel";
import { downloadBackupFile } from "@/lib/backup/export-backup";
import { getStateCounts } from "@/lib/settings/settings-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

type BackupPanelProps = {
  state: NexusLocalState;
};

export function BackupPanel({ state }: BackupPanelProps) {
  const counts = getStateCounts(state);

  return (
    <HudPanel title="Data Backup" kicker="Backup Protocol">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(counts).map(([label, value]) => (
          <div key={label} className="rounded-lg border border-cyan-300/15 p-3">
            <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
            <p className="text-xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          downloadBackupFile(state);
          toast("Backup downloaded");
        }}
        className="hud-button mt-4 px-5"
      >
        Download Backup
      </button>
    </HudPanel>
  );
}
