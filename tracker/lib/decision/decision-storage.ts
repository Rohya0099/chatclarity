import { sanitizeMultilineUserText, sanitizeUserText } from "@/lib/security/sanitize";
import type { DecisionHistoryRecord, NexusLocalState } from "@/lib/types/nexus-types";

function createLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function saveDecision(
  state: NexusLocalState,
  decision: Omit<DecisionHistoryRecord, "id" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  }
): NexusLocalState {
  const record: DecisionHistoryRecord = {
    id: decision.id ? sanitizeUserText(decision.id) : createLocalId("decision"),
    question: sanitizeMultilineUserText(decision.question).slice(0, 240),
    summary: sanitizeMultilineUserText(decision.summary).slice(0, 240),
    recommendation: sanitizeMultilineUserText(decision.recommendation).slice(0, 360),
    confidence: Math.max(0, Math.min(1, Number(decision.confidence) || 0)),
    createdAt: decision.createdAt ?? new Date().toISOString()
  };

  return {
    ...state,
    decisionHistory: [record, ...(state.decisionHistory ?? [])].slice(0, 20)
  };
}

export function getRecentDecisions(
  state: NexusLocalState,
  limit = 5
): DecisionHistoryRecord[] {
  return [...(state.decisionHistory ?? [])].slice(0, Math.max(0, limit));
}

export function clearDecisions(state: NexusLocalState): NexusLocalState {
  return {
    ...state,
    decisionHistory: []
  };
}
