import { describe, expect, it } from "vitest";
import {
  calculateNexusLifeScore,
  getLifeScoreGrade
} from "@/lib/life-score/life-score";
import { makeState } from "@/tests/utils/state";

describe("NEXUS Life Score", () => {
  it("returns a score from 0 to 1000", () => {
    const result = calculateNexusLifeScore(makeState());

    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(1000);
    expect(result.breakdown).toHaveLength(8);
  });

  it("empty local data works without crashing", () => {
    const state = {
      ...makeState(),
      tasks: [],
      habits: [],
      goals: [],
      dailyReviews: [],
      weeklyPlans: [],
      dailyHistory: [],
      stats: { dayScore: 0, xp: 0, streak: 0 },
      dailyMission: {
        ...makeState().dailyMission,
        text: ""
      },
      missionOfTheDay: "",
      goalPulse: ""
    };
    const result = calculateNexusLifeScore(state);

    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.missingDataWarnings.length).toBeGreaterThan(0);
  });

  it("high completion gives a higher score", () => {
    const low = makeState();
    low.tasks = low.tasks.map((task) => ({ ...task, completed: false }));
    low.habits = low.habits.map((habit) => ({ ...habit, completedToday: false }));
    low.stats = { ...low.stats, streak: 0 };

    const high = makeState();
    high.tasks = high.tasks.map((task) => ({ ...task, completed: true }));
    high.habits = high.habits.map((habit) => ({ ...habit, completedToday: true }));
    high.goals = [
      {
        id: "g",
        title: "Finish course",
        category: "learning",
        lifeArea: "Learning",
        timeframe: "monthly",
        progress: 90,
        completed: false,
        createdAt: "2026-05-20T00:00:00.000Z",
        updatedAt: "2026-05-20T00:00:00.000Z"
      }
    ];
    high.dailyReviews = Array.from({ length: 7 }, (_, index) => ({
      date: `2026-05-${10 + index}`,
      wins: "Done",
      challenges: "",
      mood: 4 as const,
      energy: 4 as const,
      lesson: "Keep going",
      tomorrowFocus: "Practice",
      createdAt: "2026-05-20T00:00:00.000Z",
      updatedAt: "2026-05-20T00:00:00.000Z"
    }));
    high.weeklyPlans = [
      {
        id: "w",
        weekStart: "2026-05-18",
        weekEnd: "2026-05-24",
        focus: "Learn",
        priorities: ["Practice", "Read", "Build"],
        notes: "Plan",
        plannedTaskIds: ["t"],
        plannedHabitIds: ["h"],
        linkedGoalIds: ["g"],
        createdAt: "2026-05-20T00:00:00.000Z",
        updatedAt: "2026-05-20T00:00:00.000Z"
      }
    ];
    high.stats = { ...high.stats, streak: 7 };

    expect(calculateNexusLifeScore(high).score).toBeGreaterThan(
      calculateNexusLifeScore(low).score
    );
  });

  it("maps grades correctly", () => {
    expect(getLifeScoreGrade(0)).toBe("Starting");
    expect(getLifeScoreGrade(250)).toBe("Awakening");
    expect(getLifeScoreGrade(450)).toBe("Building");
    expect(getLifeScoreGrade(650)).toBe("Strong");
    expect(getLifeScoreGrade(800)).toBe("Elite");
    expect(getLifeScoreGrade(950)).toBe("Legendary");
  });
});
