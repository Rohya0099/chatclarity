import type { AgentOutput } from "@/lib/ai/types/ai-types";

type AIStatusBadgeProps = {
  output?: Pick<AgentOutput, "confidence" | "sourceAgent" | "safetyStatus">;
  advanced?: boolean;
};

export function AIStatusBadge({ output, advanced = false }: AIStatusBadgeProps) {
  const label = output?.sourceAgent === "real-provider"
    ? "Real AI Active"
    : output?.sourceAgent === "fake-provider"
      ? "Using Local AI"
      : "Local Mock AI";
  const tone = output?.sourceAgent === "real-provider"
    ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-100"
    : "border-emerald-300/30 bg-emerald-300/10 text-emerald-200";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${tone}`}>
        {label}
      </span>
      {output ? (
        <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-xs font-semibold text-cyan-100">
          {Math.round(output.confidence * 100)}% confidence
        </span>
      ) : null}
      {advanced && output ? (
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-300">
          {output.sourceAgent}
        </span>
      ) : null}
    </div>
  );
}
