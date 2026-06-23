import type { AIActionType, AIContext } from "@/lib/ai/types/ai-types";

export type PromptBuildInput = {
  actionType: AIActionType | "action_plan" | "burnout_predictor";
  context: AIContext;
  userInput?: string;
};

export type BuiltPrompt = {
  systemPrompt: string;
  userPrompt: string;
  safetyInstructions: string[];
};
