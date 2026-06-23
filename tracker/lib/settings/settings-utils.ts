import type { NexusLocalState } from "@/lib/types/nexus-types";
import { sanitizeUserText } from "@/lib/security/sanitize";

export const APP_VERSION = "0.7.0";

export function trimWithLimit(value: string, maxLength: number): string {
  return sanitizeUserText(value).slice(0, maxLength);
}

export function getStateCounts(state: NexusLocalState) {
  return {
    tasks: state.tasks.length,
    habits: state.habits.length,
    goals: state.goals.length,
    historyRecords: state.dailyHistory.length,
    reviews: state.dailyReviews.length,
    weeklyPlans: state.weeklyPlans.length,
    goalProgressLogs: state.goalProgressLogs.length
  };
}

export function isBackupRecommended(
  state: NexusLocalState,
  localDataSize: number
): boolean {
  return (
    state.dailyHistory.length >= 7 ||
    state.goals.length >= 3 ||
    localDataSize > 100 * 1024
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round((bytes / 1024) * 10) / 10} KB`;
  }

  return `${Math.round((bytes / 1024 / 1024) * 10) / 10} MB`;
}
