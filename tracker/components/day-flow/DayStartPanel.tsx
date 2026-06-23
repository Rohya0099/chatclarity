"use client";

import Link from "next/link";
import { DailyMissionPanel } from "@/components/mission/DailyMissionPanel";
import type { DailyMission, Habit, Task, WeeklyPlan } from "@/lib/types/nexus-types";

type DayStartPanelProps = {
  mission: DailyMission;
  tasks: Task[];
  habits: Habit[];
  weeklyPlan?: WeeklyPlan;
  onSaveMission: (text: string) => void;
  onClearMission: () => void;
  onConfirm: () => void;
};

export function DayStartPanel({
  mission,
  tasks,
  habits,
  weeklyPlan,
  onSaveMission,
  onClearMission,
  onConfirm
}: DayStartPanelProps) {
  return (
    <div className="space-y-4">
      <DailyMissionPanel
        mission={mission}
        onSaveMission={onSaveMission}
        onClearMission={onClearMission}
        simpleMode
      />
      <div className="grid gap-3 lg:grid-cols-3">
        <Info title="Top tasks" items={tasks.slice(0, 3).map((task) => task.title)} />
        <Info
          title="Active habits"
          items={habits.filter((habit) => habit.active !== false).map((habit) => habit.title)}
        />
        <Info
          title="Weekly focus"
          items={[weeklyPlan?.focus || "No weekly focus yet"]}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={onConfirm} className="hud-button px-5">
          Confirm Day Plan
        </button>
        <Link
          href="/planning"
          className="hud-button-compact inline-flex items-center justify-center text-center"
        >
          Jump to Planning
        </Link>
        <Link
          href="/dashboard"
          className="hud-button-compact inline-flex items-center justify-center text-center"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}

function Info({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="hud-panel rounded-lg p-3">
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-nexus-cyan">
        {title}
      </p>
      <div className="mt-2 space-y-1.5">
        {items.length > 0 ? (
          items.map((item, index) => (
            <p key={`${item}-${index}`} className="text-sm text-slate-200">
              {item}
            </p>
          ))
        ) : (
          <p className="text-slate-400">Nothing yet.</p>
        )}
      </div>
    </div>
  );
}
