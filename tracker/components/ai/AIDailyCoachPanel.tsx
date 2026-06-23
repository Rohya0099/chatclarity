"use client";

import { useMemo } from "react";
import { AIStatusBadge } from "@/components/ai/AIStatusBadge";
import { HudPanel } from "@/components/hud/HudPanel";
import { runAIAgent } from "@/lib/ai/orchestrator";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function AIDailyCoachPanel({
  state,
  advanced = false
}: {
  state: NexusLocalState;
  advanced?: boolean;
}) {
  const output = useMemo(() => runAIAgent("daily_coach", state), [state]);

  return (
    <HudPanel title={output.title} kicker="Daily Coach">
      <div className="mb-3">
        <AIStatusBadge output={output} advanced={advanced} />
      </div>
      <p className={`${advanced ? "text-sm" : "text-base"} leading-6 text-slate-300`}>
        {output.message}
      </p>
      <div className="mt-3 grid gap-2">
        {output.recommendations.map((item) => (
          <p key={item} className="text-sm text-slate-300">
            {item}
          </p>
        ))}
      </div>
    </HudPanel>
  );
}
