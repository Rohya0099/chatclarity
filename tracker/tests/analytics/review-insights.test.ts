import { describe, expect, it } from "vitest";
import { calculateReviewInsights } from "@/lib/analytics/review-insights";

describe("review insights", () => {
  it("requires enough data", () => {
    expect(calculateReviewInsights([]).hasEnoughData).toBe(false);
  });

  it("calculates average mood and energy safely", () => {
    const insights = calculateReviewInsights([
      { date: "2026-05-18", wins: "", challenges: "", mood: 5, energy: 3, lesson: "", tomorrowFocus: "", createdAt: "", updatedAt: "" },
      { date: "2026-05-19", wins: "", challenges: "", mood: 3, energy: 5, lesson: "", tomorrowFocus: "", createdAt: "", updatedAt: "" },
      { date: "2026-05-20", wins: "", challenges: "", mood: 1, energy: 1, lesson: "", tomorrowFocus: "", createdAt: "", updatedAt: "" }
    ]);
    expect(insights.hasEnoughData).toBe(true);
    expect(insights.averageMood).toBe(3);
    expect(insights.averageEnergy).toBe(3);
    expect(insights.mostCommonWeakDay).toBeTruthy();
  });
});
