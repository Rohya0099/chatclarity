import { getTaskXpValue } from "@/lib/gamification/xp";
import { generateRealisticUserData } from "@/lib/dev/simulate-user-data";
import { getWeekEnd, getWeekStart } from "@/lib/planning/week-utils";
import type {
  DailyHistory,
  Goal,
  GoalProgressLog,
  Habit,
  NexusLocalState,
  Task,
  WeeklyPlan
} from "@/lib/types/nexus-types";

export function createStressDataState(baseState: NexusLocalState): NexusLocalState {
  const now = new Date().toISOString();
  const tasks: Task[] = Array.from({ length: 100 }, (_, index) => ({
    id: `stress-task-${index}`,
    title: `Stress task ${index + 1}`,
    completed: index % 3 === 0,
    priority: index % 2 === 0 ? "medium" : "low",
    personaCategory: baseState.profile.persona,
    xpValue: getTaskXpValue(index % 2 === 0 ? "medium" : "low"),
    recurrence: "none",
    createdAt: now,
    completedAt: index % 3 === 0 ? now : null
  }));
  const habits: Habit[] = Array.from({ length: 50 }, (_, index) => ({
    id: `stress-habit-${index}`,
    title: `Stress habit ${index + 1}`,
    completedToday: index % 2 === 0,
    streak: index % 7,
    createdAt: now,
    lastCompletedAt: index % 2 === 0 ? now : null,
    recurrence: "daily",
    active: index % 5 !== 0
  }));
  const goals: Goal[] = Array.from({ length: 20 }, (_, index) => ({
    id: `stress-goal-${index}`,
    title: `Stress goal ${index + 1}`,
    category: "personal",
    lifeArea: "Discipline",
    timeframe: "monthly",
    progress: (index * 5) % 101,
    completed: index % 10 === 0,
    createdAt: now,
    updatedAt: now
  }));
  const dailyHistory: DailyHistory[] = Array.from({ length: 60 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - index);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return {
      id: `stress-history-${index}`,
      date: dateKey,
      dayScore: (index * 7) % 101,
      xpEarned: index * 10,
      tasksCompleted: index % 8,
      totalTasks: 10,
      habitsCompleted: index % 5,
      totalHabits: 7,
      completedTaskTitles: [],
      completedHabitTitles: [],
      missionText: `Mission ${index}`,
      reviewCompleted: index % 2 === 0,
      mood: 3,
      energy: 3,
      activeGoalsCount: 5,
      completedGoalsCount: 2,
      goalAlignmentPercent: 50,
      persona: baseState.profile.persona,
      mode: baseState.profile.mode,
      createdAt: now,
      updatedAt: now
    };
  });
  const goalProgressLogs: GoalProgressLog[] = Array.from({ length: 30 }, (_, index) => ({
    id: `stress-log-${index}`,
    goalId: goals[index % goals.length].id,
    goalTitle: goals[index % goals.length].title,
    previousProgress: index,
    newProgress: index + 1,
    date: dailyHistory[index % dailyHistory.length].date,
    createdAt: now
  }));
  const weeklyPlans: WeeklyPlan[] = Array.from({ length: 8 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - index * 7);
    const weekStart = getWeekStart(date);
    return {
      id: `stress-plan-${index}`,
      weekStart,
      weekEnd: getWeekEnd(weekStart),
      focus: `Stress focus ${index + 1}`,
      priorities: ["One", "Two", "Three"],
      notes: "",
      plannedTaskIds: [],
      plannedHabitIds: [],
      linkedGoalIds: goals.slice(0, 3).map((goal) => goal.id),
      createdAt: now,
      updatedAt: now
    };
  });

  return {
    ...baseState,
    tasks,
    habits,
    goals,
    dailyHistory,
    goalProgressLogs,
    weeklyPlans
  };
}

export function createRealisticDemoDataState(): NexusLocalState {
  return generateRealisticUserData(30);
}

// Dev-only usage example:
// const stressState = createStressDataState(currentState);
// saveNexusState(stressState);
