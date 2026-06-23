"use client";

import { ChangeEvent, useRef, useState } from "react";
import { HudPanel } from "@/components/hud/HudPanel";
import {
  importBackupPayload,
  parseBackupFile,
  previewBackupPayload,
  validateBackupPayload,
  type BackupPreview
} from "@/lib/backup/import-backup";
import type { NexusBackupPayload } from "@/lib/backup/export-backup";
import type { NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

type ImportPanelProps = {
  onImported: (state: NexusLocalState) => void;
};

export function ImportPanel({ onImported }: ImportPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [payload, setPayload] = useState<NexusBackupPayload | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [error, setError] = useState("");

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setError("");
    setPayload(null);
    setPreview(null);

    if (!file) {
      return;
    }

    try {
      const parsed = await parseBackupFile(file);
      const validPayload = validateBackupPayload(parsed);
      setPayload(validPayload);
      setPreview(previewBackupPayload(validPayload));
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Import failed.");
      toast("Import failed", "error");
    } finally {
      event.target.value = "";
    }
  }

  function handleImport() {
    if (!payload) {
      return;
    }

    if (!window.confirm("Import this backup and replace current NEXUS data?")) {
      return;
    }

    const imported = importBackupPayload(payload);
    if (imported) {
      onImported(imported);
      setPayload(null);
      setPreview(null);
      toast("Backup imported");
    } else {
      setError("Could not import this backup.");
      toast("Import failed", "error");
    }
  }

  return (
    <HudPanel title="Import Data" kicker="Restore">
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="hud-button px-5"
      >
        Select Backup JSON
      </button>
      {error ? <p className="mt-3 text-red-200">{error}</p> : null}
      {preview ? (
        <div className="mt-3 rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <p className="font-bold text-white">Backup Preview</p>
          <p className="mt-2 text-sm text-slate-300">
            Version {preview.version} / {preview.persona} / {preview.mode}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {preview.tasks} tasks, {preview.habits} habits, {preview.goals} goals,
            {preview.historyRecords} history records
          </p>
          <button type="button" onClick={handleImport} className="hud-button mt-3 px-5">
            Confirm Import
          </button>
        </div>
      ) : null}
    </HudPanel>
  );
}
