import { describe, expect, it } from "vitest";
import {
  ensureDailyStateFresh,
  resetForNewDay
} from "@/lib/history/daily-history";
import { makeState } from "@/tests/utils/state";

describe("daily reset and history", () => {
  it("does not reset on the same day", () => {
    const state = makeState();
    state.lastActiveDate = "2026-05-20";
    state.tasks[0].completed = true;
    const next = ensureDailyStateFresh(state, "2026-05-20");
    expect(next.tasks[0].completed).toBe(true);
    expect(next.dailyHistory).toHaveLength(0);
  });

  it("saves one snapshot and resets completion on a new day", () => {
    const state = makeState();
    state.lastActiveDate = "2026-05-19";
    state.tasks[0].completed = true;
    state.habits[0].completedToday = true;
    const next = resetForNewDay(state, "2026-05-20");
    expect(next.dailyHistory).toHaveLength(1);
    expect(next.tasks.every((task) => !task.completed)).toBe(true);
    expect(next.habits.every((habit) => !habit.completedToday)).toBe(true);
    expect(next.profile.persona).toBe(state.profile.persona);
    expect(next.goals).toEqual(state.goals);
  });

  it("does not duplicate history after reset has already happened", () => {
    const state = makeState();
    state.lastActiveDate = "2026-05-19";
    const reset = resetForNewDay(state, "2026-05-20");
    const fresh = ensureDailyStateFresh(reset, "2026-05-20");
    expect(fresh.dailyHistory).toHaveLength(1);
  });
});
