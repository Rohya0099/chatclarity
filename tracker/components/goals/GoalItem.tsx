"use client";

import { FormEvent, KeyboardEvent, useState } from "react";
import {
  clampGoalProgress,
  goalCategories,
  goalTimeframes,
  lifeAreas
} from "@/lib/goals/goal-utils";
import { sanitizeUserText } from "@/lib/security/sanitize";
import type {
  Goal,
  GoalCategory,
  GoalTimeframe,
  LifeArea
} from "@/lib/types/nexus-types";

type GoalItemProps = {
  goal: Goal;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onToggleGoal: (id: string) => void;
  simpleMode?: boolean;
  advanced?: boolean;
};

export function GoalItem({
  goal,
  onUpdateGoal,
  onDeleteGoal,
  onToggleGoal,
  simpleMode = false,
  advanced = false
}: GoalItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(goal.title);
  const [category, setCategory] = useState<GoalCategory>(goal.category);
  const [lifeArea, setLifeArea] = useState<LifeArea>(goal.lifeArea ?? "Custom");
  const [timeframe, setTimeframe] = useState<GoalTimeframe>(goal.timeframe);
  const [progress, setProgress] = useState(String(goal.progress));
  const [confirmDelete, setConfirmDelete] = useState(false);

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = sanitizeUserText(title);

    if (!trimmedTitle) {
      return;
    }

    const nextProgress = clampGoalProgress(Number(progress));
    onUpdateGoal({
      ...goal,
      title: trimmedTitle,
      category,
      lifeArea,
      timeframe,
      progress: nextProgress,
      completed: nextProgress >= 100 ? true : goal.completed,
      updatedAt: new Date().toISOString()
    });
    setIsEditing(false);
  }

  function handleEditKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      setTitle(goal.title);
      setCategory(goal.category);
      setLifeArea(goal.lifeArea ?? "Custom");
      setTimeframe(goal.timeframe);
      setProgress(String(goal.progress));
      setIsEditing(false);
    }
  }

  function updateProgress(nextProgress: number) {
    const safeProgress = clampGoalProgress(nextProgress);
    onUpdateGoal({
      ...goal,
      progress: safeProgress,
      completed: safeProgress >= 100 ? true : goal.completed,
      updatedAt: new Date().toISOString()
    });
  }

  if (isEditing) {
    return (
      <form
        onSubmit={handleSave}
        onKeyDown={handleEditKeyDown}
        className="space-y-2.5 rounded-lg border border-cyan-300/20 bg-white/[0.04] p-3"
      >
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="h-10 w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white outline-none focus:border-nexus-cyan"
        />
        <div className="grid gap-2 md:grid-cols-4">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as GoalCategory)}
            className="h-10 rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
          >
            {goalCategories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            value={lifeArea}
            onChange={(event) => setLifeArea(event.target.value as LifeArea)}
            className="h-10 rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
          >
            {lifeAreas.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            value={timeframe}
            onChange={(event) => setTimeframe(event.target.value as GoalTimeframe)}
            className="h-10 rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
          >
            {goalTimeframes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <input
            value={progress}
            onChange={(event) => setProgress(event.target.value)}
            type="number"
            min={0}
            max={100}
            className="h-10 rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
          />
        </div>
        <input
          value={progress}
          onChange={(event) => setProgress(event.target.value)}
          type="range"
          min={0}
          max={100}
          step={5}
          className="w-full accent-cyan-300"
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="submit" className="hud-button h-10 px-4 text-sm">
            Save Goal
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="hud-button-compact text-slate-200"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      className={`rounded-lg border p-3 ${
        goal.completed
          ? "border-nexus-success/30 bg-emerald-300/5"
          : "border-cyan-300/15 bg-white/[0.03]"
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p
            className={`font-bold text-white ${simpleMode ? "text-base" : "text-sm"} ${
              goal.completed ? "line-through decoration-nexus-success/70" : ""
            }`}
          >
            {goal.title}
          </p>
          {advanced ? (
            <p className="mt-1 text-xs text-slate-400">
              {goal.lifeArea ?? "Custom"} / {goal.category} / {goal.timeframe}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onToggleGoal(goal.id)}
            className="hud-button-compact border-nexus-success/35 text-nexus-success"
          >
            {goal.completed ? "Reopen" : "Complete"}
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="hud-button-compact text-slate-200"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              if (!confirmDelete) {
                setConfirmDelete(true);
                window.setTimeout(() => setConfirmDelete(false), 3000);
                return;
              }
              onDeleteGoal(goal.id);
            }}
            className="hud-button-compact border-red-400/30 text-red-200"
          >
            {confirmDelete ? "Confirm Delete" : "Delete"}
          </button>
        </div>
      </div>
      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs text-slate-400">
          <span>Progress</span>
          <span>{goal.progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-white/10">
          <div
            className="h-2 rounded-full bg-nexus-cyan"
            style={{ width: `${goal.progress}%` }}
          />
        </div>
        {!goal.completed ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[25, 50, 75, 100].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => updateProgress(value)}
                className="hud-button-compact min-h-8 px-2 text-xs text-slate-200"
              >
                {value}%
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
