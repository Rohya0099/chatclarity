import { describe, expect, it } from "vitest";
import {
  calculateLifeAreaScores,
  getStrongestLifeArea,
  getWeakestLifeArea
} from "@/lib/life-areas/life-area-utils";

describe("life area utilities", () => {
  it("does not crash with empty data", () => {
    const scores = calculateLifeAreaScores({
      goals: [],
      tasks: [],
      habits: [],
      reviews: []
    });
    expect(scores.length).toBeGreaterThan(0);
    expect(getStrongestLifeArea(scores)?.score).toBeGreaterThanOrEqual(0);
    expect(getWeakestLifeArea(scores)?.score).toBeGreaterThanOrEqual(0);
  });
});
