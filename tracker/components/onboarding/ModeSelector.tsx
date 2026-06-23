"use client";

import type { UserMode } from "@/lib/types/nexus-types";

type ModeSelectorProps = {
  selectedMode: UserMode;
  onSelect: (mode: UserMode) => void;
};

const modes: Array<{
  id: UserMode;
  title: string;
  description: string;
}> = [
  {
    id: "simple",
    title: "Simple Mode",
    description: "Bigger buttons, fewer panels, and calmer daily guidance."
  },
  {
    id: "advanced",
    title: "Advanced HUD Mode",
    description: "Cinematic cockpit layout with more stats and command panels."
  }
];

export function ModeSelector({ selectedMode, onSelect }: ModeSelectorProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {modes.map((mode) => {
        const isSelected = selectedMode === mode.id;

        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onSelect(mode.id)}
            className={`rounded-lg border p-5 text-left transition ${
              isSelected
                ? "border-nexus-success bg-emerald-300/10 text-white shadow-[0_0_30px_rgba(0,255,156,0.16)]"
                : "border-cyan-300/20 bg-white/[0.03] text-slate-300 hover:border-nexus-success hover:bg-emerald-300/10"
            }`}
          >
            <span className="block text-lg font-bold">{mode.title}</span>
            <span className="mt-2 block text-sm leading-6 text-slate-400">
              {mode.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
