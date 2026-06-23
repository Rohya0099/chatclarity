import { describe, expect, it } from "vitest";
import {
  getLastLifeScores,
  preventDuplicateTodayScore,
  saveTodayLifeScore
} from "@/lib/life-score/life-score-history";
import { getNexusState, NEXUS_STORAGE_KEY } from "@/lib/storage/local-storage";
import { makeState } from "@/tests/utils/state";

describe("life score history", () => {
  it("prevents duplicate same-day records", () => {
    const state = saveTodayLifeScore(saveTodayLifeScore(makeState()));

    expect(state.lifeScoreHistory).toHaveLength(1);
  });

  it("returns last life scores", () => {
    const state = {
      ...makeState(),
      lifeScoreHistory: [
        { id: "1", date: "2026-05-18", score: 100, grade: "Starting", breakdown: {}, createdAt: "2026-05-18T00:00:00.000Z" },
        { id: "2", date: "2026-05-19", score: 200, grade: "Awakening", breakdown: {}, createdAt: "2026-05-19T00:00:00.000Z" }
      ]
    };

    expect(getLastLifeScores(state, 1)[0].score).toBe(200);
  });

  it("exposes duplicate prevention helper", () => {
    expect(
      preventDuplicateTodayScore([
        { id: "1", date: "2026-05-20", score: 100, grade: "Starting", breakdown: {}, createdAt: "2026-05-20T00:00:00.000Z" }
      ], "2026-05-20")
    ).toEqual([]);
  });

  it("old state migrates safely with empty history", () => {
    const legacy = makeState();
    const { lifeScoreHistory, ...withoutHistory } = legacy;
    window.localStorage.setItem(NEXUS_STORAGE_KEY, JSON.stringify(withoutHistory));

    expect(getNexusState()?.lifeScoreHistory).toEqual([]);
  });
});
