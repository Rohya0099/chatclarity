"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { sanitizeUserText } from "@/lib/security/sanitize";

type HabitFormProps = {
  onAddHabit: (title: string) => void;
  simpleMode?: boolean;
};

export function HabitForm({ onAddHabit, simpleMode = false }: HabitFormProps) {
  const [title, setTitle] = useState("");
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

    onAddHabit(trimmedTitle);
    setTitle("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setTitle("");
      inputRef.current?.blur();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-2 sm:grid-cols-[1fr_auto]">
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
          {simpleMode ? "New habit" : "Habit protocol"}
        </span>
        <input
          ref={inputRef}
          data-habit-quick-add
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={simpleMode ? "Add one small habit" : "Add a daily habit, then press Enter"}
          className={`w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-500 focus:border-nexus-cyan ${
            simpleMode ? "h-11 text-base" : "h-10 text-sm"
          }`}
        />
      </label>

      <button
        type="submit"
        disabled={!sanitizeUserText(title)}
        className={`hud-button self-end px-4 disabled:cursor-not-allowed disabled:opacity-45 ${simpleMode ? "h-11 text-base" : "h-10 text-sm"}`}
      >
        Add
      </button>
    </form>
  );
}
