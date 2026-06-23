import { describe, expect, it } from "vitest";
import {
  calculateTrendSlope,
  hasEnoughProjectionData,
  projectLifeScoreCurrent,
  projectLifeScoreOptimized,
  simulateDeclineRate,
  simulateImprovementRate
} from "@/lib/future/future-simulator";
import { makeState } from "@/tests/utils/state";

describe("future simulator", () => {
  it("keeps projections inside 0-1000", () => {
    const state = makeState();
    const current = projectLifeScoreCurrent(state, 30);
    const optimized = projectLifeScoreOptimized(state, 30);

    [...current, ...optimized].forEach((point) => {
      expect(point.score).toBeGreaterThanOrEqual(0);
      expect(point.score).toBeLessThanOrEqual(1000);
    });
  });

  it("optimized path is always at least current path", () => {
    const state = makeState();
    const current = projectLifeScoreCurrent(state, 90);
    const optimized = projectLifeScoreOptimized(state, 90);

    optimized.forEach((point, index) => {
      expect(point.score).toBeGreaterThanOrEqual(current[index].score);
    });
  });

  it("calculates trend slope", () => {
    expect(calculateTrendSlope([{ score: 100 }, { score: 120 }, { score: 140 }])).toBe(20);
    expect(calculateTrendSlope([{ score: 100 }])).toBe(0);
  });

  it("handles empty state", () => {
    const state = {
      ...makeState(),
      tasks: [],
      habits: [],
      goals: [],
      dailyReviews: [],
      lifeScoreHistory: []
    };

    expect(hasEnoughProjectionData(state)).toBe(false);
    expect(projectLifeScoreCurrent(state, 7)).toHaveLength(7);
    expect(projectLifeScoreOptimized(state, 7)).toHaveLength(7);
  });

  it("models improvement and decline from local signals", () => {
    const state = makeState();

    expect(simulateImprovementRate(state)).toBeGreaterThan(0);
    expect(simulateDeclineRate(state)).toBeGreaterThanOrEqual(0);
  });
});
