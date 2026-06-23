"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { goalCategories, goalTimeframes } from "@/lib/goals/goal-utils";
import { sanitizeUserText } from "@/lib/security/sanitize";
import type { GoalCategory, GoalTimeframe } from "@/lib/types/nexus-types";

type GoalFormProps = {
  onAddGoal: (
    title: string,
    category: GoalCategory,
    timeframe: GoalTimeframe
  ) => void;
  simpleMode?: boolean;
};

export function GoalForm({ onAddGoal, simpleMode = false }: GoalFormProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<GoalCategory>("personal");
  const [timeframe, setTimeframe] = useState<GoalTimeframe>("weekly");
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

    onAddGoal(trimmedTitle, category, timeframe);
    setTitle("");
    setCategory("personal");
    setTimeframe("weekly");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setTitle("");
      inputRef.current?.blur();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
          Quick add goal
        </span>
      <input
        ref={inputRef}
        data-goal-quick-add
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={simpleMode ? "Add one goal" : "Add a personal goal, then press Enter"}
        className={`w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-500 focus:border-nexus-cyan ${
          simpleMode ? "h-11 text-base" : "h-10 text-sm"
        }`}
      />
      </label>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as GoalCategory)}
          className="h-10 rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white outline-none focus:border-nexus-cyan"
        >
          {goalCategories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={timeframe}
          onChange={(event) => setTimeframe(event.target.value as GoalTimeframe)}
          className="h-10 rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white outline-none focus:border-nexus-cyan"
        >
          {goalTimeframes.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button type="submit" disabled={!sanitizeUserText(title)} className="hud-button h-10 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-45">
          Add
        </button>
      </div>
    </form>
  );
}
