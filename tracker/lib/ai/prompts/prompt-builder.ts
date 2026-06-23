import { redactSensitiveText } from "@/lib/ai/data-boundary";
import { baseSafetyInstructions, getSystemPrompt } from "@/lib/ai/prompts/system-prompts";
import type { BuiltPrompt, PromptBuildInput } from "@/lib/ai/prompts/prompt-types";
import type { AIContext } from "@/lib/ai/types/ai-types";

function safeContextForPrompt(context: AIContext) {
  return {
    persona: context.persona,
    mode: context.mode,
    displayName: redactSensitiveText(context.displayName).slice(0, 40) || undefined,
    lifeFocus: redactSensitiveText(context.lifeFocus).slice(0, 120) || undefined,
    today: context.today,
    activeTasks: context.activeTasks.slice(0, 8),
    activeHabits: context.activeHabits.slice(0, 8),
    activeGoals: context.activeGoals.slice(0, 8),
    last7Days: context.last7Days.slice(-7),
    weeklyFocus: redactSensitiveText(context.weeklyFocus).slice(0, 120) || undefined,
    latestReview: context.latestReview,
    lifeAreaScores: context.lifeAreaScores.slice(0, 8),
    recentChatMessages: context.recentChatMessages?.slice(-5),
    activePlanProgress: context.activePlanProgress?.slice(0, 3),
    burnoutRisk: context.burnoutRisk
  };
}

function outputInstruction(actionType: PromptBuildInput["actionType"]): string {
  if (actionType === "decision_support") {
    return "Return JSON-like sections: summary, pros, cons, risks, recommendation, confidence, reasoning, nextSteps, and include a professional-advice disclaimer.";
  }
  if (actionType === "action_plan") {
    return "Return a preview only: title, summary, tasks, habits, weeklyPlan. Do not create or apply anything.";
  }
  if (actionType === "chat") {
    return "Return a short answer, reasoning, and 2-3 actionable steps in a supportive coaching tone.";
  }
  return "Return concise structured guidance with a title, message, recommendations, and confidence.";
}

export function buildProviderPrompt({
  actionType,
  context,
  userInput
}: PromptBuildInput): BuiltPrompt {
  const approvedContext = safeContextForPrompt(context);
  const safeInput = redactSensitiveText(userInput).slice(0, 600);

  return {
    systemPrompt: [
      getSystemPrompt(actionType),
      "You are preparing a response for a local-first personal growth app.",
      "You must not request raw user data or provider credentials."
    ].join("\n"),
    userPrompt: [
      `Action type: ${actionType}`,
      `Approved summarized context: ${JSON.stringify(approvedContext)}`,
      safeInput ? `User input: ${safeInput}` : "User input: none",
      outputInstruction(actionType)
    ].join("\n"),
    safetyInstructions: [...baseSafetyInstructions]
  };
}
