"use client";

import Link from "next/link";
import { HudPanel } from "@/components/hud/HudPanel";
import { LifeScoreBreakdown } from "@/components/life-score/LifeScoreBreakdown";
import { LifeScoreGradeBadge } from "@/components/life-score/LifeScoreGradeBadge";
import { LifeScoreTrend } from "@/components/life-score/LifeScoreTrend";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import { getLastLifeScores, getLifeScoreTrend } from "@/lib/life-score/life-score-history";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function LifeScoreCard({
  state,
  advanced = false,
  showBreakdown = false,
  onRefresh
}: {
  state: NexusLocalState;
  advanced?: boolean;
  showBreakdown?: boolean;
  onRefresh?: () => void;
}) {
  const result = calculateNexusLifeScore(state);
  const trend = getLifeScoreTrend(state);
  const isEarlyScore = result.score < 400;
  const simpleStatus = isEarlyScore
    ? "You're just getting started. Build momentum step by step."
    : trend === "up" || result.score >= 400
      ? "You are improving"
      : "Keep building steady momentum.";

  return (
    <HudPanel title={advanced ? "NEXUS Life Score" : "Life Score"} kicker="NLS">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <LifeScoreGradeBadge grade={result.grade} />
          <div className="mt-3 flex items-end gap-2">
            <p className="text-5xl font-black text-white md:text-6xl">{result.score}</p>
            <p className="pb-2 text-sm font-bold text-slate-400">/1000</p>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
            {advanced ? result.message : simpleStatus}
          </p>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
            Your score improves with consistency and completed actions.
          </p>
          {result.missingDataWarnings.length ? (
            <p className={`mt-2 text-xs font-semibold ${isEarlyScore ? "text-emerald-200" : "uppercase tracking-[0.12em] text-amber-200"}`}>
              {isEarlyScore
                ? "Start with one task and one habit today."
                : `Not enough data yet in ${result.missingDataWarnings.length} areas`}
            </p>
          ) : null}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link href="/life-score" className="hud-button-compact inline-flex items-center justify-center text-center">
              View Details
            </Link>
            {onRefresh ? (
              <button type="button" onClick={onRefresh} className="hud-button-compact text-slate-200">
                Refresh Score
              </button>
            ) : null}
          </div>
        </div>
        {advanced ? (
          <div className="w-full lg:max-w-sm">
            <LifeScoreTrend history={getLastLifeScores(state, 7)} trend={trend} />
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Mini label="Strongest" value={result.strongestArea?.label ?? "Not enough data"} />
              <Mini label="Weakest" value={result.weakestArea?.label ?? "Not enough data"} />
            </div>
          </div>
        ) : null}
      </div>
      {showBreakdown ? (
        <div className="mt-4">
          <LifeScoreBreakdown breakdown={result.breakdown} compact={!advanced} />
        </div>
      ) : null}
    </HudPanel>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-bold text-white">{value}</p>
    </div>
  );
}
