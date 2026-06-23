import { APP_VERSION } from "@/lib/settings/settings-utils";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type NexusBackupPayload = {
  app: "NEXUS";
  version: string;
  exportedAt: string;
  data: NexusLocalState;
};

export function createBackupPayload(state: NexusLocalState): NexusBackupPayload {
  return {
    app: "NEXUS",
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: state
  };
}

export function downloadBackupFile(state: NexusLocalState): void {
  if (typeof window === "undefined") {
    return;
  }

  const today = new Date();
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const payload = createBackupPayload(state);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nexus-backup-${dateKey}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
