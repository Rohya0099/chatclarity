import { calculateNexusLifeScore, getLifeScoreTrend as getTrend } from "@/lib/life-score/life-score";
import { getTodayKey } from "@/lib/history/daily-history";
import type { LifeScoreHistoryRecord, NexusLocalState } from "@/lib/types/nexus-types";

export function preventDuplicateTodayScore(
  history: LifeScoreHistoryRecord[],
  todayKey = getTodayKey()
): LifeScoreHistoryRecord[] {
  return history.filter((record) => record.date !== todayKey);
}

export function saveTodayLifeScore(state: NexusLocalState): NexusLocalState {
  const result = calculateNexusLifeScore(state);
  const now = new Date().toISOString();
  const todayKey = getTodayKey();
  const record: LifeScoreHistoryRecord = {
    id: `life-score-${todayKey}`,
    date: todayKey,
    score: result.score,
    grade: result.grade,
    breakdown: Object.fromEntries(
      result.breakdown.map((part) => [part.key, part.score])
    ),
    createdAt: now
  };

  return {
    ...state,
    lifeScoreHistory: [...preventDuplicateTodayScore(state.lifeScoreHistory ?? [], todayKey), record].slice(-90),
    updatedAt: now
  };
}

export function getLastLifeScores(
  state: NexusLocalState,
  days: number
): LifeScoreHistoryRecord[] {
  return [...(state.lifeScoreHistory ?? [])].slice(-days);
}

export function getLifeScoreTrend(state: NexusLocalState): "up" | "down" | "flat" | "new" {
  return getTrend(state.lifeScoreHistory ?? []);
}
