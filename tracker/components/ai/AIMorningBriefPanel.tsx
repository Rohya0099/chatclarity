"use client";

import { useMemo } from "react";
import { AIStatusBadge } from "@/components/ai/AIStatusBadge";
import { HudPanel } from "@/components/hud/HudPanel";
import { runAIAgent } from "@/lib/ai/orchestrator";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function AIMorningBriefPanel({
  state,
  advanced = false
}: {
  state: NexusLocalState;
  advanced?: boolean;
}) {
  const output = useMemo(() => runAIAgent("morning_brief", state), [state]);

  return (
    <HudPanel title={advanced ? "AI Systems Preview" : "Local AI Preview"} kicker="Morning Brief">
      <div className="mb-3">
        <AIStatusBadge output={output} advanced={advanced} />
      </div>
      <p className="text-sm leading-6 text-slate-300">
        Local AI Preview - no data leaves this browser.
      </p>
      <div className="mt-3 grid gap-2">
        {output.recommendations.map((item, index) => (
          <p key={item} className="rounded-lg border border-cyan-300/15 bg-black/10 p-2.5 text-sm text-slate-200">
            {index + 1}. {item}
          </p>
        ))}
      </div>
    </HudPanel>
  );
}
