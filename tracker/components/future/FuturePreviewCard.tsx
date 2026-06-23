import Link from "next/link";
import { projectLifeScoreCurrent, projectLifeScoreOptimized } from "@/lib/future/future-simulator";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function FuturePreviewCard({ state }: { state: NexusLocalState }) {
  const currentScore = calculateNexusLifeScore(state).score;
  const currentProjected = projectLifeScoreCurrent(state, 30).at(-1)?.score ?? currentScore;
  const optimizedProjected = projectLifeScoreOptimized(state, 30).at(-1)?.score ?? currentScore;

  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
        Future Self
      </p>
      <p className="mt-2 text-lg font-black text-white">
        Stay consistent: {currentScore} {"->"} {currentProjected}
      </p>
      <p className="mt-1 text-sm font-bold text-cyan-100">
        With a steadier rhythm: {currentScore} {"->"} {optimizedProjected}
      </p>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        This is who you become if you keep showing up.
      </p>
      <Link href="/future" className="hud-button-compact mt-3 inline-flex items-center justify-center text-center">
        See Full Future
      </Link>
    </div>
  );
}
