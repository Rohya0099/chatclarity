"use client";

import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { sanitizeUserText } from "@/lib/security/sanitize";
import type { Habit } from "@/lib/types/nexus-types";

type HabitItemProps = {
  habit: Habit;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string) => void;
  onUpdateTitle?: (id: string, title: string) => void;
  advanced?: boolean;
  simpleMode?: boolean;
};

export function HabitItem({
  habit,
  onToggle,
  onDelete,
  onToggleActive,
  onUpdateTitle,
  advanced = false,
  simpleMode = false
}: HabitItemProps) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(habit.title);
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
    if (safeTitle && safeTitle !== habit.title) {
      onUpdateTitle?.(habit.id, safeTitle);
    }
    setDraftTitle(safeTitle || habit.title);
    setEditing(false);
  }

  function handleEditKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") saveTitle();
    if (event.key === "Escape") {
      setDraftTitle(habit.title);
      setEditing(false);
    }
  }

  return (
    <div className={`rounded-lg border p-2.5 transition ${habit.active === false ? "border-slate-500/20 bg-white/[0.015] opacity-75" : habit.completedToday ? "border-cyan-300/25 bg-cyan-300/[0.075] shadow-[0_14px_34px_rgba(34,211,238,0.08)] momentum-complete" : "border-cyan-300/15 bg-white/[0.03]"}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          className={`flex min-h-10 flex-1 items-center gap-2 rounded-lg border px-2.5 text-left transition ${
            habit.completedToday
              ? "border-cyan-300/35 bg-cyan-300/10 text-slate-300"
              : "border-cyan-300/20 bg-black/10 text-white hover:border-nexus-cyan"
          }`}
        >
          <button type="button" onClick={() => onToggle(habit.id)} aria-label={habit.completedToday ? "Mark habit incomplete" : "Mark habit complete"}>
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[0.62rem] ${
              habit.completedToday
                ? "border-nexus-cyan bg-nexus-cyan text-[#071018]"
                : "border-nexus-cyan"
            }`}
          >
            {habit.completedToday ? "✓" : ""}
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
            <button type="button" onClick={() => onUpdateTitle && setEditing(true)} className={`min-w-0 flex-1 text-left ${simpleMode ? "text-base" : "text-sm"}`}>
              {habit.title}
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
            onDelete(habit.id);
          }}
          className={`hud-button-compact border-red-400/30 text-red-200 hover:border-nexus-danger hover:bg-red-400/10 ${
            simpleMode ? "text-sm" : ""
          }`}
        >
          {confirmDelete ? "Confirm" : "Delete"}
        </button>
        <button
          type="button"
          onClick={() => onToggleActive(habit.id)}
          className="hud-button-compact text-slate-200"
        >
          {habit.active === false ? "Enable" : "Pause"}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 text-[0.68rem] font-bold uppercase tracking-[0.06em]">
          <span className="rounded-full border border-nexus-success/40 px-2 py-0.5 text-nexus-success">
            {habit.completedToday ? "Done today" : "Open today"}
          </span>
        {advanced ? (
          <>
          <span className="rounded-full border border-cyan-300/25 px-2 py-0.5 text-nexus-cyan">
            20 Momentum
          </span>
          <span className="rounded-full border border-cyan-300/15 px-2 py-0.5 text-slate-300">
            rhythm {habit.streak}
          </span>
          <span className="rounded-full border border-cyan-300/15 px-2 py-0.5 text-slate-300">
            {habit.active === false ? "paused" : `repeats ${habit.recurrence ?? "daily"}`}
          </span>
          </>
        ) : (
          <span className="rounded-full border border-cyan-300/15 px-2 py-0.5 text-slate-300">
            {habit.active === false ? "paused" : habit.recurrence ?? "daily"}
          </span>
        )}
        </div>
    </div>
  );
}
