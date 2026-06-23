import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import { getRecentChatContext } from "@/lib/ai/chat-storage";
import { runDecisionAnalysis } from "@/lib/decision/decision-engine";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function runChatAgent(state: NexusLocalState, userMessage: string): AgentOutput {
  const safeMessage = sanitizeMultilineUserText(userMessage).slice(0, 500);

  if (/\b(should i|what should i do)\b/i.test(safeMessage)) {
    const analysis = runDecisionAnalysis(state, safeMessage);

    return createAgentOutput({
      type: "chat",
      title: "NEXUS Decision Coach",
      message:
        `Short answer: ${analysis.recommendation}\n\n` +
        `Reasoning: ${analysis.reasoning}`,
      recommendations: analysis.nextSteps,
      confidence: analysis.confidence,
      sourceAgent: "chat-agent-decision-route"
    });
  }

  const lifeScore = calculateNexusLifeScore(state);
  const openGoals = state.goals.filter((goal) => !goal.completed).slice(0, 2);
  const incompleteHabits = state.habits
    .filter((habit) => habit.active !== false && !habit.completedToday)
    .slice(0, 2);
  const recentHistory = state.dailyHistory.slice(-3);
  const recentChat = getRecentChatContext(state, 5);
  const goalLine = openGoals.length
    ? `Your active goal signal points at ${openGoals.map((goal) => goal.title).join(", ")}.`
    : "You do not have much active goal data yet.";
  const habitLine = incompleteHabits.length
    ? `The habit loop to protect is ${incompleteHabits.map((habit) => habit.title).join(", ")}.`
    : "Your active habits look settled for today.";
  const historyLine = recentHistory.length
    ? `Recent local scores average ${Math.round(recentHistory.reduce((sum, day) => sum + day.dayScore, 0) / recentHistory.length)}.`
    : "There is not enough recent history yet.";

  return createAgentOutput({
    type: "chat",
    title: "NEXUS Coach",
    message:
      `Short answer: ${safeMessage ? "take the smallest useful next step." : "ask me what you want to improve next."}\n\n` +
      `Reasoning: your NEXUS Life Score is ${lifeScore.score}/1000 (${lifeScore.grade}). ${goalLine} ${habitLine} ${historyLine} ` +
      `I am only using local summaries and ${recentChat.length} recent chat messages.`,
    recommendations: [
      "Pick one action you can finish in 20 minutes.",
      "Tie it to one active goal or habit.",
      "Review the result tonight so tomorrow has better signal."
    ],
    confidence: lifeScore.score > 0 ? 0.72 : 0.48,
    sourceAgent: "chat-agent"
  });
}
