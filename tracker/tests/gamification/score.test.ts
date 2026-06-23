import { describe, expect, it } from "vitest";
import { calculateCompletionStats } from "@/lib/gamification/score";
import type { Habit, Task } from "@/lib/types/nexus-types";

const task = (completed: boolean): Task => ({
  id: crypto.randomUUID(),
  title: "Task",
  completed,
  priority: "medium",
  personaCategory: "Student",
  xpValue: 20,
  recurrence: "none",
  createdAt: "2026-05-20T00:00:00.000Z",
  completedAt: completed ? "2026-05-20T01:00:00.000Z" : null
});

const habit = (completedToday: boolean): Habit => ({
  id: crypto.randomUUID(),
  title: "Habit",
  completedToday,
  streak: 0,
  createdAt: "2026-05-20T00:00:00.000Z",
  lastCompletedAt: completedToday ? "2026-05-20T01:00:00.000Z" : null,
  recurrence: "daily",
  active: true
});

describe("day score", () => {
  it("is 0 with no tasks or habits", () => {
    expect(calculateCompletionStats([], []).dayScore).toBe(0);
  });

  it("weights tasks at 60 and habits at 40", () => {
    expect(calculateCompletionStats([task(true)], []).dayScore).toBe(60);
    expect(calculateCompletionStats([], [habit(true)]).dayScore).toBe(40);
    expect(calculateCompletionStats([task(true)], [habit(true)]).dayScore).toBe(100);
  });
});
