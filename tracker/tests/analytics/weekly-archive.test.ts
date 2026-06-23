import { describe, expect, it } from "vitest";
import { calculateWeeklyArchive, groupDailyHistoryByWeek } from "@/lib/analytics/weekly-archive";
import type { DailyHistory } from "@/lib/types/nexus-types";

const record = (date: string, score: number, xp: number): DailyHistory => ({
  id: date,
  date,
  dayScore: score,
  xpEarned: xp,
  tasksCompleted: 1,
  totalTasks: 1,
  habitsCompleted: 1,
  totalHabits: 1,
  completedTaskTitles: [],
  completedHabitTitles: [],
  missionText: "",
  reviewCompleted: true,
  mood: 3,
  energy: 3,
  activeGoalsCount: 0,
  completedGoalsCount: 0,
  goalAlignmentPercent: 0,
  persona: "Student",
  mode: "simple",
  createdAt: "",
  updatedAt: ""
});

describe("weekly archive", () => {
  it("handles empty history", () => {
    expect(calculateWeeklyArchive([])).toEqual([]);
  });

  it("groups by Monday-Sunday and totals values", () => {
    const archive = calculateWeeklyArchive([
      record("2026-05-18", 80, 20),
      record("2026-05-19", 60, 30)
    ]);
    expect(Object.keys(groupDailyHistoryByWeek([record("2026-05-18", 80, 20)]))[0]).toBe("2026-05-18");
    expect(archive[0].averageScore).toBe(70);
    expect(archive[0].totalXp).toBe(50);
  });
});
