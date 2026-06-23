import { redactSensitiveText } from "@/lib/ai/data-boundary";
import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import { runDecisionAnalysisFromContext } from "@/lib/decision/decision-engine";
import type { AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";

export function runDecisionSupportAgent(input: AgentInput): AgentOutput {
  const decision = redactSensitiveText(input.optionalInput ?? "").replace(/\s+/g, " ").trim();
  const analysis = runDecisionAnalysisFromContext(input.context, decision);

  return createAgentOutput({
    type: "decision",
    title: "Local Decision Analysis",
    message: decision
      ? `${analysis.summary} Recommendation: ${analysis.recommendation}`
      : "Add a decision question to get local rule-based guidance.",
    recommendations: [
      `Pros: ${analysis.pros[0] ?? "Use a small test to gather signal."}`,
      `Cons: ${analysis.cons[0] ?? "Avoid overcommitting too early."}`,
      `Risk: ${analysis.risks[0] ?? "This is not professional advice."}`,
      `Next: ${analysis.nextSteps[0] ?? "Define one reversible step."}`
    ],
    confidence: decision ? analysis.confidence : 0.35,
    sourceAgent: "decision-support-agent"
  });
}
