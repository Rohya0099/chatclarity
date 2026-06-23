import type { UserMode, UserPersona } from "@/lib/types/nexus-types";

type HudHeaderProps = {
  persona: UserPersona;
  mode: UserMode;
  displayName?: string;
  lifeFocus?: string;
};

export function HudHeader({ persona, mode, displayName, lifeFocus }: HudHeaderProps) {
  const modeLabel = mode === "simple" ? "Simple Mode" : "Advanced HUD Mode";
  const welcomeName = displayName?.trim() || persona;

  return (
    <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-nexus-cyan">
          NEXUS Life OS
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
          Welcome, {welcomeName}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          {lifeFocus?.trim()
            ? lifeFocus
            : "Your local-first command center is online for clarity, discipline, and daily execution."}
        </p>
      </div>
      <div className="hud-chip w-fit">{modeLabel}</div>
    </header>
  );
}
