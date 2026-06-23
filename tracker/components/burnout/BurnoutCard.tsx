import { calculateBurnoutRisk, type BurnoutLevel } from "@/lib/burnout/burnout-engine";
import type { NexusLocalState } from "@/lib/types/nexus-types";

const levelStyles: Record<BurnoutLevel, { label: string; ring: string; text: string; fill: string }> = {
  low: {
    label: "Low",
    ring: "border-emerald-300/25",
    text: "text-emerald-200",
    fill: "bg-emerald-300"
  },
  moderate: {
    label: "Moderate",
    ring: "border-amber-300/30",
    text: "text-amber-200",
    fill: "bg-amber-300"
  },
  high: {
    label: "High",
    ring: "border-orange-300/35",
    text: "text-orange-200",
    fill: "bg-orange-300"
  },
  critical: {
    label: "Critical",
    ring: "border-rose-300/35",
    text: "text-rose-200",
    fill: "bg-rose-300"
  }
};

export function BurnoutCard({ state, compact = false }: { state: NexusLocalState; compact?: boolean }) {
  const risk = calculateBurnoutRisk(state);
  const style = levelStyles[risk.level];

  return (
    <div className={`rounded-lg border ${style.ring} bg-white/[0.035] p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
            Burnout Check
          </p>
          <h3 className="mt-1 text-lg font-black text-white">Capacity Risk</h3>
        </div>
        <div className="text-right">
          <p className={`text-xl font-black ${style.text}`}>{risk.score}/100</p>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
            {style.label}
          </p>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/25">
        <div
          className={`h-full rounded-full ${style.fill}`}
          style={{ width: `${risk.score}%` }}
        />
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-300">{risk.message}</p>

      {!compact && risk.signals.length ? (
        <div className="mt-3 grid gap-2">
          {risk.signals.slice(0, 2).map((signal) => (
            <p key={signal} className="rounded-md border border-white/10 bg-black/10 px-3 py-2 text-xs text-slate-300">
              {signal}
            </p>
          ))}
        </div>
      ) : null}

      <div className="mt-3 grid gap-2">
        {risk.recommendations.slice(0, compact ? 1 : 2).map((recommendation) => (
          <p key={recommendation} className="text-sm font-semibold text-slate-100">
            {recommendation}
          </p>
        ))}
      </div>
    </div>
  );
}
