"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { sanitizeUserText } from "@/lib/security/sanitize";
import type { Goal, TaskPriority, TaskRecurrence } from "@/lib/types/nexus-types";

type TaskFormProps = {
  onAddTask: (
    title: string,
    priority: TaskPriority,
    goalId?: string,
    recurrence?: TaskRecurrence
  ) => void;
  goals: Goal[];
  simpleMode?: boolean;
};

const priorities: TaskPriority[] = ["low", "medium", "high"];

export function TaskForm({ onAddTask, goals, simpleMode = false }: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [goalId, setGoalId] = useState("");
  const [recurrence, setRecurrence] = useState<TaskRecurrence>("none");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = sanitizeUserText(title);

    if (!trimmedTitle) {
      return;
    }

    onAddTask(trimmedTitle, priority, goalId || undefined, recurrence);
    setTitle("");
    setPriority("medium");
    setGoalId("");
    setRecurrence("none");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setTitle("");
      setPriority("medium");
      setGoalId("");
      setRecurrence("none");
      inputRef.current?.blur();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
          {simpleMode ? "Quick add task" : "Task command"}
        </span>
        <input
          ref={inputRef}
          data-task-quick-add
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={simpleMode ? "Add one clear task" : "Add a mission task, then press Enter"}
          className={`w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-500 focus:border-nexus-cyan ${
            simpleMode ? "h-11 text-base" : "h-10 text-sm"
          }`}
        />
      </label>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[0.7fr_1fr_0.7fr_auto]">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
            Priority
          </span>
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as TaskPriority)}
            className={`w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-white outline-none transition focus:border-nexus-cyan ${
              simpleMode ? "h-11 text-base" : "h-10 text-sm"
            }`}
          >
            {priorities.map((item) => (
              <option key={item} value={item}>
                {item[0].toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
            Goal
          </span>
          <select
            value={goalId}
            onChange={(event) => setGoalId(event.target.value)}
            className={`w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-white outline-none transition focus:border-nexus-cyan ${
              simpleMode ? "h-11 text-base" : "h-10 text-sm"
            }`}
          >
            <option value="">No goal</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
            Repeat
          </span>
          <select
            value={recurrence}
            onChange={(event) => setRecurrence(event.target.value as TaskRecurrence)}
            className={`w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-white outline-none transition focus:border-nexus-cyan ${
              simpleMode ? "h-11 text-base" : "h-10 text-sm"
            }`}
          >
            <option value="none">No repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={!sanitizeUserText(title)}
          className={`hud-button self-end px-4 disabled:cursor-not-allowed disabled:opacity-45 ${simpleMode ? "h-11 text-base" : "h-10 text-sm"}`}
        >
          Add
        </button>
      </div>
    </form>
  );
}
