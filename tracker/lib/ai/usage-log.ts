import type { AIActionType } from "@/lib/ai/types/ai-types";

export type SafeAIUsageLogEntry = {
  timestamp: string;
  sessionId: string;
  actionType: AIActionType;
  tokenEstimate: number;
  status: "success" | "failure";
};

const usageLogs: SafeAIUsageLogEntry[] = [];

export function logAIUsage(entry: Omit<SafeAIUsageLogEntry, "timestamp">) {
  usageLogs.push({
    timestamp: new Date().toISOString(),
    sessionId: entry.sessionId,
    actionType: entry.actionType,
    tokenEstimate: entry.tokenEstimate,
    status: entry.status
  });
}

export function getAIUsageLogsForTests(): SafeAIUsageLogEntry[] {
  return [...usageLogs];
}

export function resetAIUsageLogsForTests() {
  usageLogs.length = 0;
}
