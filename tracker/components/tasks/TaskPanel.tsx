"use client";

import { HudPanel } from "@/components/hud/HudPanel";
import { TaskForm } from "@/components/tasks/TaskForm";
import { TaskItem } from "@/components/tasks/TaskItem";
import { EmptyState } from "@/components/ui/EmptyState";
import { getGoalTitle } from "@/lib/goals/goal-utils";
import {
  calculateTaskPriority,
  getPriorityLevel,
  sortTasksByPriority
} from "@/lib/priority/priority-engine";
import type {
  Goal,
  NexusLocalState,
  Task,
  TaskPriority,
  TaskRecurrence
} from "@/lib/types/nexus-types";

type TaskPanelProps = {
  tasks: Task[];
  goals: Goal[];
  state?: NexusLocalState;
  onAddTask: (
    title: string,
    priority: TaskPriority,
    goalId?: string,
    recurrence?: TaskRecurrence
  ) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onUpdateTaskTitle?: (id: string, title: string) => void;
  simpleMode?: boolean;
  advanced?: boolean;
};

export function TaskPanel({
  tasks,
  goals,
  state,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onUpdateTaskTitle,
  simpleMode = false,
  advanced = false
}: TaskPanelProps) {
  const sortedTasks = state ? sortTasksByPriority(tasks, state) : tasks;
  const focusTasks = sortedTasks.filter((task) => !task.completed).slice(0, 3);

  return (
    <HudPanel title={simpleMode ? "Tasks" : "Today's Tasks"} kicker="Execution">
      <div className="space-y-3">
        <TaskForm onAddTask={onAddTask} goals={goals} simpleMode={simpleMode} />

        {state && focusTasks.length > 0 ? (
          <div className="rounded-lg border border-cyan-300/20 bg-cyan-300/[0.06] p-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
              Today&apos;s Focus
            </p>
            <div className="mt-2 grid gap-2">
              {focusTasks.map((task) => {
                const score = calculateTaskPriority(task, state);
                return (
                  <p key={task.id} className="flex items-center justify-between gap-3 text-sm text-slate-200">
                    <span className="truncate">{task.title}</span>
                    <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-300">
                      {getPriorityLevel(score)}
                    </span>
                  </p>
                );
              })}
            </div>
          </div>
        ) : null}

        {tasks.length > 0 ? (
          <div className="space-y-2.5">
            {sortedTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggleTask}
                onDelete={onDeleteTask}
                onUpdateTitle={onUpdateTaskTitle}
                goalTitle={getGoalTitle(goals, task.goalId)}
                advanced={advanced}
                simpleMode={simpleMode}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="T"
            title="Add your first task to begin"
            message="Choose one clear action you can complete today."
            actionLabel="Add first task"
            onAction={() => document.querySelector<HTMLInputElement>("[data-task-quick-add]")?.focus()}
          />
        )}
      </div>
    </HudPanel>
  );
}
