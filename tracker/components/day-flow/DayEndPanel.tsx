"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { Habit, NexusLocalState, Task } from "@/lib/types/nexus-types";

type DayEndPanelProps = {
  state: NexusLocalState;
  completedTasks: Task[];
  completedHabits: Habit[];
  onSaveTomorrowFocus: (focus: string) => void;
  onComplete: () => void;
};

export function DayEndPanel({
  state,
  completedTasks,
  completedHabits,
  onSaveTomorrowFocus,
  onComplete
}: DayEndPanelProps) {
  const [focus, setFocus] = useState(state.tomorrowFocus ?? "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSaveTomorrowFocus(sanitizeMultilineUserText(focus));
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Day Score" value={`${state.stats.dayScore}%`} />
        <Metric label="Completed Tasks" value={completedTasks.length} />
        <Metric label="Completed Habits" value={completedHabits.length} />
      </div>
      <div className="hud-panel rounded-lg p-3.5">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-nexus-cyan">
          Mission
        </p>
        <p className="mt-2 text-lg font-bold text-white">
          {state.dailyMission.text || "No mission saved today."}
        </p>
      </div>
      <form onSubmit={handleSubmit} className="hud-panel rounded-lg p-3.5">
        <label className="block">
          <span className="mb-2 block font-semibold text-slate-300">
            Tomorrow focus
          </span>
          <textarea
            value={focus}
            onChange={(event) => setFocus(event.target.value)}
            className="min-h-20 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
          />
        </label>
        <button type="submit" className="hud-button mt-3 px-5">
          Save Tomorrow Focus
        </button>
      </form>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/review" className="hud-button inline-flex items-center justify-center px-5">
          Complete Review
        </Link>
        <button type="button" onClick={onComplete} className="hud-button px-5">
          Finish Day End
        </button>
        <Link
          href="/dashboard"
          className="hud-button-compact inline-flex items-center justify-center text-center"
        >
          Return Dashboard
        </Link>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="hud-panel rounded-lg p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-nexus-cyan">{value}</p>
    </div>
  );
}
