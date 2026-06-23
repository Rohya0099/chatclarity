import { buildSafeAIContext } from "@/lib/ai/data-boundary";
import { runDailyCoachAgent } from "@/lib/ai/agents/daily-coach-agent";
import { runDecisionSupportAgent } from "@/lib/ai/agents/decision-support-agent";
import { runGoalGapAgent } from "@/lib/ai/agents/goal-gap-agent";
import { runHabitCoachAgent } from "@/lib/ai/agents/habit-coach-agent";
import { runLifeScoreAgent } from "@/lib/ai/agents/life-score-agent";
import { runMorningBriefAgent } from "@/lib/ai/agents/morning-brief-agent";
import { runWeeklyDebriefAgent } from "@/lib/ai/agents/weekly-debrief-agent";
import {
  safetyCheckOutput,
  simplifyForSimpleMode,
  validateAgentOutput
} from "@/lib/ai/safety/ai-safety";
import type { AIActionType, AgentInput, AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function runLocalAgent(input: AgentInput): AgentOutput {
  switch (input.actionType) {
    case "morning_brief":
      return runMorningBriefAgent(input);
    case "daily_coach":
      return runDailyCoachAgent(input);
    case "goal_gap":
      return runGoalGapAgent(input);
    case "habit_coach":
      return runHabitCoachAgent(input);
    case "weekly_debrief":
      return runWeeklyDebriefAgent(input);
    case "life_score_explanation":
      return runLifeScoreAgent(input);
    case "decision_support":
      return runDecisionSupportAgent(input);
    case "chat":
      return runDailyCoachAgent({ ...input, actionType: "daily_coach" });
    default:
      return runDailyCoachAgent({ ...input, actionType: "daily_coach" });
  }
}

export function runAIAgent(
  actionType: AIActionType,
  state: NexusLocalState,
  optionalInput?: string
): AgentOutput {
  const context = buildSafeAIContext(state);
  const rawOutput = runLocalAgent({ actionType, context, optionalInput });
  const validOutput = validateAgentOutput(rawOutput);
  const safeOutput = safetyCheckOutput(validOutput);
  return simplifyForSimpleMode(safeOutput, context.mode);
}

export function runDailyAISet(state: NexusLocalState): AgentOutput[] {
  return [
    runAIAgent("morning_brief", state),
    runAIAgent("daily_coach", state),
    runAIAgent("goal_gap", state),
    runAIAgent("habit_coach", state)
  ];
}
