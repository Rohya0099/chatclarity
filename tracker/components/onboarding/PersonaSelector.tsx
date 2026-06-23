"use client";

import { personaOptions } from "@/lib/personas/persona-defaults";
import type { UserPersona } from "@/lib/types/nexus-types";

type PersonaSelectorProps = {
  selectedPersona: UserPersona;
  onSelect: (persona: UserPersona) => void;
};

export function PersonaSelector({
  selectedPersona,
  onSelect
}: PersonaSelectorProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {personaOptions.map((persona) => {
        const isSelected = selectedPersona === persona;

        return (
          <button
            key={persona}
            type="button"
            onClick={() => onSelect(persona)}
            className={`min-h-20 rounded-lg border p-4 text-left text-base font-semibold transition ${
              isSelected
                ? "border-nexus-cyan bg-cyan-300/10 text-white shadow-hud-strong"
                : "border-cyan-300/20 bg-white/[0.03] text-slate-300 hover:border-nexus-cyan hover:bg-cyan-300/10"
            }`}
          >
            {persona}
          </button>
        );
      })}
    </div>
  );
}
