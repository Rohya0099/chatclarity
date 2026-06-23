import {
  getFutureConstraintMessage,
  type FutureProjectionPoint
} from "@/lib/future/future-simulator";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function FutureSummary({
  currentPath,
  optimizedPath,
  days,
  state
}: {
  currentPath: FutureProjectionPoint[];
  optimizedPath: FutureProjectionPoint[];
  days: number;
  state?: NexusLocalState;
}) {
  const currentScore = currentPath.at(-1)?.score ?? 0;
  const optimizedScore = optimizedPath.at(-1)?.score ?? 0;
  const difference = Math.max(0, optimizedScore - currentScore);
  const message = difference >= 100
    ? "Your future self has a lot waiting inside today's focus."
    : difference >= 40
      ? "Small daily choices can still create a visible identity shift."
      : "Your paths are close. Keep protecting the rhythm.";

  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Current rhythm" value={currentScore} tone="text-slate-300" />
        <Metric label="Steady path" value={optimizedScore} tone="text-cyan-100" />
        <Metric label="Momentum lift" value={difference} tone="text-cyan-100" />
      </div>
      <p className="mt-4 text-lg font-bold text-white">
        In {days} days, consistency can create a {difference}-point lift.
      </p>
      <p className="mt-2 text-sm leading-6 text-slate-300">{message}</p>
      <p className="mt-3 text-sm text-slate-400">
        Future-self cue: complete the top 3 priority tasks, maintain the critical habit, and finish one weekly review loop.
      </p>
      {state ? (
        <ConstraintMessage message={getFutureConstraintMessage(state)} />
      ) : null}
    </div>
  );
}

function ConstraintMessage({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <p className="mt-3 rounded-md border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-sm font-semibold text-cyan-100">
      {message}
    </p>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/10 p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-black ${tone}`}>{value}</p>
    </div>
  );
}
