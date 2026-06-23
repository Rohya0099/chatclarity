import { describe, expect, it } from "vitest";
import { getNexusState, NEXUS_STORAGE_KEY } from "@/lib/storage/local-storage";

describe("state migrations", () => {
  it("migrates Phase 1 style state", () => {
    window.localStorage.setItem(
      NEXUS_STORAGE_KEY,
      JSON.stringify({
        profile: {
          persona: "Student",
          mode: "simple",
          onboardingCompleted: true,
          createdAt: "2026-05-01T00:00:00.000Z"
        },
        tasks: [{ id: "t1", title: "Study", completed: false, source: "default" }],
        habits: [{ id: "h1", title: "Read", completedToday: false, streak: 0 }],
        stats: { dayScore: 0, xp: 0, streak: 0 },
        missionOfTheDay: "Study",
        goalPulse: "Ready",
        updatedAt: "2026-05-01T00:00:00.000Z"
      })
    );

    const state = getNexusState();
    expect(state?.goals).toEqual([]);
    expect(state?.dailyHistory).toEqual([]);
    expect(state?.tasks[0].priority).toBe("medium");
    expect(state?.habits[0].active).toBe(true);
  });

  it("migrates old goals without lifeArea and old Phase 5 state without analytics logs", () => {
    window.localStorage.setItem(
      NEXUS_STORAGE_KEY,
      JSON.stringify({
        profile: {
          persona: "Creator",
          mode: "advanced",
          onboardingCompleted: true,
          createdAt: "2026-05-01T00:00:00.000Z"
        },
        tasks: [],
        habits: [],
        goals: [{ id: "g1", title: "Get job", category: "career", timeframe: "monthly", progress: 10, completed: false, createdAt: "2026-05-01T00:00:00.000Z", updatedAt: "2026-05-01T00:00:00.000Z" }],
        dailyHistory: [],
        weeklyPlans: [],
        recurringTaskTemplates: [],
        dailyReviews: [],
        dailyMission: { id: "m", date: "2026-05-01", text: "", createdAt: "2026-05-01T00:00:00.000Z", updatedAt: "2026-05-01T00:00:00.000Z" },
        lastActiveDate: "2026-05-01",
        stats: { dayScore: 0, xp: 0, streak: 0 },
        missionOfTheDay: "",
        goalPulse: "",
        updatedAt: "2026-05-01T00:00:00.000Z"
      })
    );

    const state = getNexusState();
    expect(state?.profile.persona).toBe("Creator");
    expect(state?.goals[0].lifeArea).toBe("Career");
    expect(state?.goalProgressLogs).toEqual([]);
  });
});
