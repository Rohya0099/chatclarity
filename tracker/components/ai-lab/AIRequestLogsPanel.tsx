import { HudPanel } from "@/components/hud/HudPanel";
import { getRecentAIRequestLogs } from "@/lib/ai/audit/ai-request-audit";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function AIRequestLogsPanel({ state }: { state: NexusLocalState }) {
  const logs = getRecentAIRequestLogs(state);

  return (
    <HudPanel title="AI Request Audit" kicker="Metadata Only">
      <div className="grid gap-2">
        {logs.length ? (
          logs.map((log) => (
            <div key={log.id} className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-white">{log.actionType}</p>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-300">
                  {log.status} / {log.provider}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {log.contextCategoriesUsed.join(", ") || "minimal"} / ~{log.estimatedTokens} tokens / ${log.simulatedCost.toFixed(6)}
              </p>
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3 text-sm text-slate-300">
            No AI request logs yet.
          </p>
        )}
      </div>
    </HudPanel>
  );
}
