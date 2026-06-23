import { describe, expect, it } from "vitest";
import {
  generateRealisticUserData,
  generateRealisticUserDataThroughDay
} from "@/lib/dev/simulate-user-data";
import { runAIAgent } from "@/lib/ai/orchestrator";
import { calculateBurnoutRisk } from "@/lib/burnout/burnout-engine";
import {
  projectLifeScoreCurrent,
  projectLifeScoreOptimized
} from "@/lib/future/future-simulator";

describe("realistic user data simulation", () => {
  it("creates a rising, burnout dip, and recovery curve", () => {
    const state = generateRealisticUserData(30);
    const scores = state.lifeScoreHistory ?? [];

    expect(scores).toHaveLength(30);
    expect(scores[4].score).toBeGreaterThan(scores[0].score);
    expect(scores[14].score).toBeLessThan(scores[9].score);
    expect(scores[29].score).toBeGreaterThan(scores[14].score);
    expect(state.dailyHistory).toHaveLength(30);
    expect(state.dailyReviews.length).toBeGreaterThan(20);
  });

  it("detects burnout during the simulated dip and recovery after stabilization", () => {
    const burnoutState = generateRealisticUserDataThroughDay(30, 15);
    const recoveredState = generateRealisticUserData(30);

    expect(calculateBurnoutRisk(burnoutState).level).toBe("high");
    expect(calculateBurnoutRisk(recoveredState).level).toBe("low");
  });

  it("gives the future simulator an optimized path above the current path", () => {
    const state = generateRealisticUserData(30);
    const current = projectLifeScoreCurrent(state, 30);
    const optimized = projectLifeScoreOptimized(state, 30);

    expect(current.at(-1)?.score).toBeLessThanOrEqual(optimized.at(-1)?.score ?? 0);
    expect((optimized.at(-1)?.score ?? 0) - (current.at(-1)?.score ?? 0)).toBeGreaterThan(0);
  });

  it("produces usable local AI coaching context", () => {
    const state = generateRealisticUserData(30);
    const output = runAIAgent("daily_coach", state);

    expect(output.safetyStatus).toBe("safe");
    expect(output.message.length).toBeGreaterThan(20);
    expect(output.recommendations.length).toBeGreaterThan(0);
  });
});
