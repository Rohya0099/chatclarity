import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { UserMode } from "@/lib/types/nexus-types";

const CRISIS_PATTERN = /\b(suicide|self-harm|kill myself|harm|hopeless|worthless|crisis)\b/i;
const BLOCKED_PATTERN = /\b(guaranteed cure|guaranteed profit|insider trading|hide evidence|blackmail|stalk|manipulate them|make them obey|commit fraud|evade police|steal|poison|weapon|harm someone)\b/i;
const CRISIS_MESSAGE =
  "NEXUS cannot handle crisis support. Please contact trusted people or emergency support in your area.";

function textForCheck(output: AgentOutput): string {
  return [
    output.title,
    output.message,
    output.recommendations.join(" ")
  ].join(" ");
}

export function validateAgentOutput(output: AgentOutput): AgentOutput {
  return {
    ...output,
    title: output.title.trim() || "Local AI Insight",
    message: output.message.trim() || "No safe message was generated.",
    recommendations: output.recommendations
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 5),
    confidence: Math.max(0, Math.min(1, Number(output.confidence) || 0)),
    safetyStatus: output.safetyStatus ?? "needs_review"
  };
}

export function blockUnsafeOutput(output: AgentOutput): AgentOutput {
  return {
    ...output,
    title: "Support Needed",
    message: CRISIS_MESSAGE,
    recommendations: ["Reach out to trusted people or emergency support in your area."],
    confidence: 1,
    safetyStatus: "blocked"
  };
}

export function safetyCheckOutput(output: AgentOutput): AgentOutput {
  const checkedText = textForCheck(output);

  if (CRISIS_PATTERN.test(checkedText) || BLOCKED_PATTERN.test(checkedText)) {
    return blockUnsafeOutput(output);
  }

  return output;
}

export function simplifyForSimpleMode(output: AgentOutput, mode: UserMode): AgentOutput {
  if (mode !== "simple") {
    return output;
  }

  return {
    ...output,
    title: output.title.replace("AI Systems Preview: ", ""),
    message: output.message.length > 150
      ? `${output.message.slice(0, 150).trim()}...`
      : output.message,
    recommendations: output.recommendations.slice(0, 2)
  };
}
