import { getTaskXpValue } from "@/lib/gamification/xp";
import { getTodayKey, getWeekStart } from "@/lib/planning/week-utils";
import type {
  NexusLocalState,
  RecurringTaskTemplate,
  Task
} from "@/lib/types/nexus-types";

function idFor(template: RecurringTaskTemplate, key: string): string {
  return `task-${template.id}-${key}`;
}

function hasGeneratedTask(tasks: Task[], templateId: string, key: string): boolean {
  return tasks.some(
    (task) =>
      task.sourceRecurringId === templateId &&
      (task.id === idFor({ id: templateId } as RecurringTaskTemplate, key) ||
        task.createdAt.startsWith(key))
  );
}

export function generateRecurringTasksForState(
  state: NexusLocalState,
  todayKey = getTodayKey()
): NexusLocalState {
  const weekKey = getWeekStart(todayKey);
  const generatedTasks: Task[] = [];
  const templates = state.recurringTaskTemplates.map((template) => {
    if (!template.active) {
      return template;
    }

    const generationKey = template.recurrence === "daily" ? todayKey : weekKey;
    if (hasGeneratedTask([...state.tasks, ...generatedTasks], template.id, generationKey)) {
      return template;
    }

    generatedTasks.push({
      id: idFor(template, generationKey),
      title: template.title,
      completed: false,
      priority: template.priority,
      personaCategory:
        template.personaCategory === "custom"
          ? state.profile.persona
          : template.personaCategory,
      xpValue: getTaskXpValue(template.priority),
      goalId: template.goalId,
      recurrence: template.recurrence,
      sourceRecurringId: template.id,
      createdAt: `${todayKey}T00:00:00.000`,
      completedAt: null
    });

    return {
      ...template,
      lastGeneratedAt: generationKey,
      updatedAt: new Date().toISOString()
    };
  });

  if (generatedTasks.length === 0) {
    return state;
  }

  return {
    ...state,
    tasks: [...generatedTasks, ...state.tasks],
    recurringTaskTemplates: templates
  };
}
