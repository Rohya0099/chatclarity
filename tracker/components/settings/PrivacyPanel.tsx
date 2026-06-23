"use client";

import { HudPanel } from "@/components/hud/HudPanel";
import { downloadBackupFile } from "@/lib/backup/export-backup";
import { formatBytes } from "@/lib/settings/settings-utils";
import { getRawLocalData, NEXUS_STORAGE_KEY } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

type PrivacyPanelProps = {
  state: NexusLocalState;
  localDataSize: number;
};

export function PrivacyPanel({ state, localDataSize }: PrivacyPanelProps) {
  async function copyRawData() {
    const raw = getRawLocalData();
    if (!raw || !navigator.clipboard) {
      window.alert("Clipboard is unavailable. Use Download Backup instead.");
      return;
    }
    await navigator.clipboard.writeText(raw);
  }

  return (
    <HudPanel title="Privacy Controls" kicker="Privacy Matrix">
      <p className="text-sm leading-6 text-slate-300">
        NEXUS currently stores your data only in this browser using localStorage.
        Nothing is uploaded to a server.
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Info label="Storage key" value={NEXUS_STORAGE_KEY} />
        <Info label="Approximate size" value={formatBytes(localDataSize)} />
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={copyRawData} className="hud-button px-5">
          Copy Raw Data
        </button>
        <button
          type="button"
          onClick={() => downloadBackupFile(state)}
          className="hud-button px-5"
        >
          Download Backup
        </button>
      </div>
    </HudPanel>
  );
}

function Info({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 break-all text-sm font-bold text-white">{value}</p>
    </div>
  );
}
