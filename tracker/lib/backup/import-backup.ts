import type { NexusBackupPayload } from "@/lib/backup/export-backup";
import { replaceNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type BackupPreview = {
  version: string;
  exportedAt: string;
  persona: string;
  mode: string;
  tasks: number;
  habits: number;
  goals: number;
  historyRecords: number;
  reviews: number;
  weeklyPlans: number;
};

const backupPayloadKeys = ["app", "version", "exportedAt", "data"];
const nexusStateKeys = [
  "profile",
  "tasks",
  "habits",
  "goals",
  "goalProgressLogs",
  "dailyMission",
  "dailyReviews",
  "weeklyPlans",
  "customization",
  "recurringTaskTemplates",
  "dayStartCompletedForDate",
  "dayEndCompletedForDate",
  "tomorrowFocus",
  "dailyHistory",
  "aiInsights",
  "localAIEnabled",
  "aiConsent",
  "aiUsage",
  "aiRequestLogs",
  "lifeScoreHistory",
  "aiChatHistory",
  "decisionHistory",
  "actionPlans",
  "planReviews",
  "aiTriggerMeta",
  "aiProactive",
  "subscription",
  "focusModeEnabled",
  "lastActiveDate",
  "stats",
  "missionOfTheDay",
  "goalPulse",
  "updatedAt"
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.getPrototypeOf(value) === Object.prototype;
}

function hasOnlyKeys(value: Record<string, unknown>, allowedKeys: string[]): boolean {
  return Object.keys(value).every((key) => allowedKeys.includes(key));
}

export function parseBackupFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(JSON.parse(String(reader.result)));
      } catch {
        reject(new Error("This file is not valid JSON."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read this file."));
    reader.readAsText(file);
  });
}

export function validateBackupPayload(payload: unknown): NexusBackupPayload {
  if (!isPlainRecord(payload) || !hasOnlyKeys(payload, backupPayloadKeys)) {
    throw new Error("This backup has an unsupported structure.");
  }

  const candidate = payload as Partial<NexusBackupPayload>;

  if (candidate?.app !== "NEXUS") {
    throw new Error("This is not a NEXUS backup file.");
  }

  if (
    typeof candidate.version !== "string" ||
    typeof candidate.exportedAt !== "string" ||
    !isPlainRecord(candidate.data) ||
    !hasOnlyKeys(candidate.data, nexusStateKeys)
  ) {
    throw new Error("This backup has an unsupported structure.");
  }

  if (!candidate.data?.profile?.persona || !candidate.data?.profile?.mode) {
    throw new Error("This backup is missing a valid NEXUS profile.");
  }

  return candidate as NexusBackupPayload;
}

export function previewBackupPayload(payload: NexusBackupPayload): BackupPreview {
  const state = payload.data as NexusLocalState;

  return {
    version: payload.version,
    exportedAt: payload.exportedAt,
    persona: state.profile.persona,
    mode: state.profile.mode,
    tasks: Array.isArray(state.tasks) ? state.tasks.length : 0,
    habits: Array.isArray(state.habits) ? state.habits.length : 0,
    goals: Array.isArray(state.goals) ? state.goals.length : 0,
    historyRecords: Array.isArray(state.dailyHistory)
      ? state.dailyHistory.length
      : 0,
    reviews: Array.isArray(state.dailyReviews) ? state.dailyReviews.length : 0,
    weeklyPlans: Array.isArray(state.weeklyPlans) ? state.weeklyPlans.length : 0
  };
}

export function importBackupPayload(payload: NexusBackupPayload): NexusLocalState | null {
  return replaceNexusState(payload.data);
}
