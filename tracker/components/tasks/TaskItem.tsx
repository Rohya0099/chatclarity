"use client";

import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { sanitizeUserText } from "@/lib/security/sanitize";
import type { Task } from "@/lib/types/nexus-types";

type TaskItemProps = {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateTitle?: (id: string, title: string) => void;
  goalTitle?: string | null;
  advanced?: boolean;
  simpleMode?: boolean;
};

const priorityClasses = {
  low: "border-nexus-success/40 text-nexus-success",
  medium: "border-nexus-warning/40 text-nexus-warning",
  high: "border-nexus-danger/50 text-nexus-danger"
};

export function TaskItem({
  task,
  onToggle,
  onDelete,
  onUpdateTitle,
  goalTitle,
  advanced = false,
  simpleMode = false
}: TaskItemProps) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const editRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      editRef.current?.focus();
      editRef.current?.select();
    }
  }, [editing]);

  function saveTitle() {
    const safeTitle = sanitizeUserText(draftTitle);
    if (!safeTitle) {
      setDraftTitle(task.title);
      setEditing(false);
      return;
    }
    if (safeTitle !== task.title) {
      onUpdateTitle?.(task.id, safeTitle);
    }
    setEditing(false);
  }

  function handleEditKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      saveTitle();
    }
    if (event.key === "Escape") {
      setDraftTitle(task.title);
      setEditing(false);
    }
  }

  return (
    <div className={`rounded-lg border p-2.5 transition ${
      task.completed ? "border-cyan-300/25 bg-cyan-300/[0.075] shadow-[0_14px_34px_rgba(34,211,238,0.08)]" : "border-cyan-300/15 bg-white/[0.03]"
    } ${task.completed ? "momentum-complete" : ""}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className={`flex min-h-10 flex-1 items-center gap-2 rounded-lg border px-2.5 ${
          task.completed ? "border-cyan-300/35 bg-cyan-300/10 text-slate-300" : "border-cyan-300/20 bg-black/10 text-white"
        }`}>
          <button
            type="button"
            onClick={() => onToggle(task.id)}
            aria-label={task.completed ? "Mark task incomplete" : "Mark task complete"}
            className="shrink-0"
          >
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[0.62rem] ${
              task.completed
                ? "border-nexus-cyan bg-nexus-cyan text-[#071018]"
                : "border-nexus-cyan"
            }`}
          >
            {task.completed ? "✓" : ""}
          </span>
          </button>
          {editing ? (
            <input
              ref={editRef}
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              onBlur={saveTitle}
              onKeyDown={handleEditKeyDown}
              className="h-8 min-w-0 flex-1 rounded-md border border-cyan-300/25 bg-[#0E1728] px-2 text-sm text-white outline-none focus:border-nexus-cyan"
            />
          ) : (
            <button
              type="button"
              onClick={() => onUpdateTitle && setEditing(true)}
              className={`min-w-0 flex-1 text-left ${simpleMode ? "text-base" : "text-sm"} ${
                task.completed ? "line-through decoration-nexus-cyan/70" : ""
              }`}
            >
              {task.title}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (!confirmDelete) {
              setConfirmDelete(true);
              window.setTimeout(() => setConfirmDelete(false), 2800);
              return;
            }
            onDelete(task.id);
          }}
          className={`hud-button-compact border-red-400/30 text-red-200 hover:border-nexus-danger hover:bg-red-400/10 ${
            simpleMode ? "text-sm" : ""
          }`}
        >
          {confirmDelete ? "Confirm" : "Delete"}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 text-[0.68rem] font-bold uppercase tracking-[0.06em]">
          <span className={`rounded-full border px-2 py-0.5 ${priorityClasses[task.priority]}`}>
            {task.priority}
          </span>
        {advanced ? (
          <>
          <span className="rounded-full border border-cyan-300/25 px-2 py-0.5 text-nexus-cyan">
            {task.xpValue} Momentum
          </span>
          <span className="rounded-full border border-cyan-300/15 px-2 py-0.5 text-slate-300">
            {task.personaCategory}
          </span>
          {goalTitle ? (
            <span className="rounded-full border border-nexus-success/30 px-2 py-0.5 text-nexus-success">
              goal: {goalTitle}
            </span>
          ) : null}
          {task.recurrence && task.recurrence !== "none" ? (
            <span className="rounded-full border border-cyan-300/25 px-2 py-0.5 text-slate-300">
              repeats {task.recurrence}
            </span>
          ) : null}
          </>
        ) : null}
        {!advanced && goalTitle ? (
          <span className="rounded-full border border-nexus-success/30 px-2 py-0.5 text-nexus-success">
            {goalTitle}
          </span>
        ) : null}
        </div>
    </div>
  );
}
