import { describe, expect, it } from "vitest";
import { getStreakStatus, isStreakActive } from "@/lib/gamification/streak";
import { getTodayKey } from "@/lib/history/daily-history";
import type { DailyHistory } from "@/lib/types/nexus-types";

const day = (date: string, score: number): DailyHistory => ({
  id: date,
  date,
  dayScore: score,
  xpEarned: 0,
  tasksCompleted: 0,
  totalTasks: 0,
  habitsCompleted: 0,
  totalHabits: 0,
  completedTaskTitles: [],
  completedHabitTitles: [],
  missionText: "",
  reviewCompleted: false,
  mood: null,
  energy: null,
  activeGoalsCount: 0,
  completedGoalsCount: 0,
  goalAlignmentPercent: 0,
  persona: "Student",
  mode: "simple",
  createdAt: "",
  updatedAt: ""
});

describe("streak", () => {
  it("marks successful days at 70+", () => {
    expect(isStreakActive(70)).toBe(true);
    expect(isStreakActive(69)).toBe(false);
  });

  it("reports at-risk and broken states", () => {
    expect(getStreakStatus([], 50).status).toBe("at-risk");
    const yesterday = getTodayKey(new Date(Date.now() - 86_400_000));
    const dayBeforeYesterday = getTodayKey(new Date(Date.now() - 172_800_000));
    const broken = getStreakStatus([day(yesterday, 40), day(dayBeforeYesterday, 20)], 40);
    expect(broken.status).toBe("broken");
  });
});
