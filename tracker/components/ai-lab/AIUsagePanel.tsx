import { HudPanel } from "@/components/hud/HudPanel";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function AIUsagePanel({ state }: { state: NexusLocalState }) {
  const usage = state.aiUsage;

  return (
    <HudPanel title="Usage Guards" kicker="Local Counters">
      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="Fake requests today" value={usage?.fakeProviderRequestsToday ?? 0} />
        <Metric label="Real requests today" value={usage?.realProviderRequestsToday ?? 0} />
        <Metric label="Decision tests today" value={usage?.decisionRequestsToday ?? 0} />
        <Metric label="Estimated tokens" value={usage?.estimatedTokensToday ?? 0} />
        <Metric label="Simulated cost" value={`$${(usage?.simulatedCostToday ?? 0).toFixed(6)}`} />
        <Metric label="Real estimated cost" value={`$${(usage?.realCostToday ?? 0).toFixed(6)}`} />
      </div>
    </HudPanel>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
    </div>
  );
}
