import { describe, expect, it } from "vitest";
import {
  HABIT_COMPLETION_XP,
  calculateHabitXp,
  getTaskXpValue
} from "@/lib/gamification/xp";

describe("xp", () => {
  it("maps task priority values", () => {
    expect(getTaskXpValue("low")).toBe(10);
    expect(getTaskXpValue("medium")).toBe(20);
    expect(getTaskXpValue("high")).toBe(35);
  });

  it("awards habit xp only when completed today", () => {
    expect(HABIT_COMPLETION_XP).toBe(20);
    expect(
      calculateHabitXp([
        {
          id: "h",
          title: "Habit",
          completedToday: true,
          streak: 1,
          createdAt: "",
          lastCompletedAt: "",
          recurrence: "daily",
          active: true
        }
      ])
    ).toBe(20);
  });
});
