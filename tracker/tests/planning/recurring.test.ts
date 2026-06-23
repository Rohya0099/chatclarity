import { describe, expect, it } from "vitest";
import { resetForNewDay } from "@/lib/history/daily-history";
import { generateRecurringTasksForState } from "@/lib/planning/recurring";
import { makeState } from "@/tests/utils/state";

describe("recurring systems", () => {
  it("generates a daily recurring task once per day", () => {
    const state = makeState();
    state.recurringTaskTemplates = [{
      id: "rt1",
      title: "Daily focus",
      priority: "low",
      personaCategory: "Student",
      recurrence: "daily",
      active: true,
      createdAt: "2026-05-19T00:00:00.000Z",
      updatedAt: "2026-05-19T00:00:00.000Z"
    }];
    const once = generateRecurringTasksForState(state, "2026-05-20");
    const twice = generateRecurringTasksForState(once, "2026-05-20");
    expect(once.tasks.filter((task) => task.sourceRecurringId === "rt1")).toHaveLength(1);
    expect(twice.tasks.filter((task) => task.sourceRecurringId === "rt1")).toHaveLength(1);
  });

  it("generates weekly recurring task once per week", () => {
    const state = makeState();
    state.recurringTaskTemplates = [{
      id: "rtw",
      title: "Weekly review",
      priority: "medium",
      personaCategory: "custom",
      recurrence: "weekly",
      active: true,
      createdAt: "2026-05-18T00:00:00.000Z",
      updatedAt: "2026-05-18T00:00:00.000Z"
    }];
    const monday = generateRecurringTasksForState(state, "2026-05-18");
    const friday = generateRecurringTasksForState(monday, "2026-05-22");
    expect(friday.tasks.filter((task) => task.sourceRecurringId === "rtw")).toHaveLength(1);
  });

  it("does not generate disabled templates and does not duplicate habits", () => {
    const state = makeState();
    state.recurringTaskTemplates = [{
      id: "disabled",
      title: "Skip",
      priority: "medium",
      personaCategory: "custom",
      recurrence: "daily",
      active: false,
      createdAt: "2026-05-18T00:00:00.000Z",
      updatedAt: "2026-05-18T00:00:00.000Z"
    }];
    state.habits[0].completedToday = true;
    const next = resetForNewDay(state, "2026-05-20");
    expect(next.tasks.some((task) => task.sourceRecurringId === "disabled")).toBe(false);
    expect(next.habits).toHaveLength(state.habits.length);
    expect(next.habits[0].completedToday).toBe(false);
  });
});
