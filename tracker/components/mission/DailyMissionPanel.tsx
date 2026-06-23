"use client";

import { FormEvent, useState } from "react";
import { HudPanel } from "@/components/hud/HudPanel";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { DailyMission } from "@/lib/types/nexus-types";

type DailyMissionPanelProps = {
  mission: DailyMission;
  onSaveMission: (text: string) => void;
  onClearMission: () => void;
  simpleMode?: boolean;
  advanced?: boolean;
};

export function DailyMissionPanel({
  mission,
  onSaveMission,
  onClearMission,
  simpleMode = false,
  advanced = false
}: DailyMissionPanelProps) {
  const [text, setText] = useState(mission.text);
  const title = simpleMode
    ? "My main mission today"
    : "Primary Daily Mission Directive";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedText = sanitizeMultilineUserText(text);

    if (!trimmedText) {
      return;
    }

    onSaveMission(trimmedText);
  }

  return (
    <HudPanel title={title} kicker="Today">
      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={simpleMode ? "What matters most today?" : "Enter today's mission directive"}
          className={`min-h-20 w-full resize-none rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-white outline-none transition placeholder:text-slate-500 focus:border-nexus-cyan ${
            simpleMode ? "text-base leading-7" : "text-sm leading-6"
          }`}
        />
        {mission.text ? (
          <p className="rounded-lg border border-cyan-300/15 bg-black/10 p-2.5 text-sm leading-6 text-slate-200">
            {advanced ? "Current directive: " : ""}
            {mission.text}
          </p>
        ) : (
          <p className="rounded-lg border border-cyan-300/15 bg-black/10 p-2.5 text-sm text-slate-400">
            No mission saved for today yet.
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="submit" className="hud-button px-4">
            Save Mission
          </button>
          <button
            type="button"
            onClick={() => {
              setText("");
              onClearMission();
            }}
            className="hud-button-compact border-red-400/30 text-red-200 hover:border-nexus-danger hover:bg-red-400/10"
          >
            Clear Mission
          </button>
        </div>
      </form>
    </HudPanel>
  );
}
