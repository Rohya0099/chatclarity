import { describe, expect, it } from "vitest";
import {
  calculateBurnoutRisk,
  classifyBurnoutLevel,
  getBurnoutSignals
} from "@/lib/burnout/burnout-engine";
import { makeState } from "../utils/state";
import type { DailyHistory, Goal, Habit, LifeScoreHistoryRecord, Task } from "@/lib/types/nexus-types";

const now = "2026-05-21T00:00:00.000Z";

function task(id: string, completed = false): Task {
  return {
    id,
    title: `Task ${id}`,
    completed,
    priority: "medium",
    personaCategory: "Student",
    xpValue: 20,
    recurrence: "none",
    createdAt: now,
    completedAt: completed ? now : null
  };
}

function habit(id: string, completedToday = false, streak = 0): Habit {
  return {
    id,
    title: `Habit ${id}`,
    completedToday,
    streak,
    active: true,
    recurrence: "daily",
    createdAt: now,
    lastCompletedAt: completedToday ? now : null
  };
}

function goal(id: string): Goal {
  return {
    id,
    title: `Goal ${id}`,
    category: "personal",
    lifeArea: "Discipline",
    timeframe: "monthly",
    progress: 5,
    completed: false,
    createdAt: now,
    updatedAt: now
  };
}

function historyScore(score: number, index: number): LifeScoreHistoryRecord {
  return {
    id: `score-${index}`,
    date: `2026-05-${10 + index}`,
    score,
    grade: "Building",
    breakdown: {},
    createdAt: now
  };
}

function dailyHistory(id: string, date: string, reviewCompleted = false): DailyHistory {
  return {
    id,
    date,
    dayScore: 35,
    xpEarned: 0,
    tasksCompleted: 0,
    totalTasks: 3,
    habitsCompleted: 0,
    totalHabits: 3,
    completedTaskTitles: [],
    completedHabitTitles: [],
    missionText: "",
    reviewCompleted,
    mood: null,
    energy: null,
    activeGoalsCount: 0,
    completedGoalsCount: 0,
    goalAlignmentPercent: 0,
    persona: "Student",
    mode: "simple",
    createdAt: now,
    updatedAt: now
  };
}

describe("burnout engine", () => {
  it("classifies score boundaries", () => {
    expect(classifyBurnoutLevel(0)).toBe("low");
    expect(classifyBurnoutLevel(31)).toBe("moderate");
    expect(classifyBurnoutLevel(61)).toBe("high");
    expect(classifyBurnoutLevel(81)).toBe("critical");
  });

  it("returns a safe low-risk default for empty data", () => {
    const state = makeState();
    state.tasks = [];
    state.habits = [];
    state.goals = [];
    state.dailyHistory = [];
    state.lifeScoreHistory = [];
    state.stats.streak = 1;

    const risk = calculateBurnoutRisk(state);

    expect(risk.score).toBeGreaterThanOrEqual(0);
    expect(risk.level).toBe("low");
    expect(risk.recommendations.length).toBeGreaterThan(0);
  });

  it("detects task overload and low completion", () => {
    const state = makeState();
    state.tasks = Array.from({ length: 12 }, (_, index) => task(`open-${index}`));
    state.habits = [];
    state.stats.streak = 1;

    const risk = calculateBurnoutRisk(state);

    expect(risk.score).toBeGreaterThanOrEqual(31);
    expect(risk.signals).toContain("You are taking on too many tasks daily");
    expect(risk.signals).toContain("Your task completion rate is dropping");
    expect(risk.recommendations).toContain("Reduce tasks to top 3.");
  });

  it("detects habit inconsistency and streak breaks", () => {
    const state = makeState();
    state.tasks = [task("done", true), task("open")];
    state.habits = [habit("a"), habit("b"), habit("c", true, 2)];
    state.stats.streak = 0;
    state.dailyHistory = [dailyHistory("d1", "2026-05-19"), dailyHistory("d2", "2026-05-20")];

    const signals = getBurnoutSignals(state);

    expect(signals).toContain("Your habit consistency dropped");
    expect(signals).toContain("Your daily rhythm needs a gentle restart");
  });

  it("detects declining life score trend and too many goals", () => {
    const state = makeState();
    state.tasks = [task("done", true), task("open")];
    state.habits = [habit("a", true, 3)];
    state.goals = Array.from({ length: 7 }, (_, index) => goal(`goal-${index}`));
    state.lifeScoreHistory = [720, 680, 640, 600].map(historyScore);
    state.stats.streak = 2;

    const risk = calculateBurnoutRisk(state);

    expect(risk.signals).toContain("Your life score is declining");
    expect(risk.signals).toContain("You are carrying too many active goals");
    expect(risk.recommendations).toContain("Focus on consistency, not volume.");
    expect(risk.score).toBeLessThanOrEqual(100);
  });
});
