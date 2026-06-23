"use client";

import { getRealAIUsageRemaining, getSubscriptionLimits, isProUser, upgradeToPro } from "@/lib/subscription/subscription-gate";
import type { NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

type UpgradeCardProps = {
  state: NexusLocalState;
  onStateChanged: (state: NexusLocalState) => void;
  compact?: boolean;
};

export function UpgradeCard({ state, onStateChanged, compact = false }: UpgradeCardProps) {
  const pro = isProUser(state);
  const limits = getSubscriptionLimits(state);
  const remaining = getRealAIUsageRemaining(state);

  function handleUpgrade() {
    onStateChanged(upgradeToPro(state));
    toast("NEXUS Pro enabled in demo mode");
  }

  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.035] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
            Subscription
          </p>
          <h3 className="mt-1 text-lg font-black text-white">
            {pro ? "NEXUS Pro" : "Upgrade to NEXUS Pro"}
          </h3>
          <p className="mt-1 text-sm leading-6 text-slate-300">
            {pro
              ? "Demo Pro is active locally. No payment gateway is connected yet."
              : "Unlock higher AI usage, advanced insights, and deeper future simulation."}
          </p>
        </div>
        <span className={`w-fit rounded-full border px-3 py-1 text-xs font-black uppercase tracking-[0.12em] ${pro ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-200" : "border-white/10 bg-white/[0.04] text-slate-200"}`}>
          {pro ? "Pro" : "Free"}
        </span>
      </div>

      <div className={`mt-3 grid gap-2 ${compact ? "" : "sm:grid-cols-3"}`}>
        <Metric label="Real AI left" value={`${remaining}/${limits.realAICallsPerDay}`} />
        <Metric label="Decision limit" value={`${limits.decisionCallsPerDay}/day`} />
        <Metric label="Future depth" value={`${limits.futureSimulationMaxDays} days`} />
      </div>

      {!compact ? (
        <ul className="mt-3 grid gap-1.5 text-sm text-slate-300">
          <li>Higher real AI call limits</li>
          <li>Advanced insights access</li>
          <li>Mock price: ₹199/month</li>
        </ul>
      ) : null}

      {!pro ? (
        <button type="button" onClick={handleUpgrade} className="hud-button mt-3 px-5">
          Upgrade (Demo)
        </button>
      ) : null}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/10 p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 font-black text-white">{value}</p>
    </div>
  );
}
