import { buildConsentFilteredAIContext, redactSensitiveText } from "@/lib/ai/data-boundary";
import { safetyCheckOutput, validateAgentOutput } from "@/lib/ai/safety/ai-safety";
import { createAgentOutput } from "@/lib/ai/agents/agent-utils";
import { calculateBurnoutRisk } from "@/lib/burnout/burnout-engine";
import { calculateNexusLifeScore } from "@/lib/life-score/life-score";
import type { AIContext } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export type DecisionType =
  | "career"
  | "health"
  | "productivity"
  | "learning"
  | "personal";

export type DecisionAnalysis = {
  summary: string;
  contextUsed: string[];
  pros: string[];
  cons: string[];
  risks: string[];
  recommendation: string;
  confidence: number;
  reasoning: string;
  nextSteps: string[];
  decisionType: DecisionType;
};

const CAREER_TERMS = /\b(job|career|work|business|client|apply|interview|resume|income|role)\b/i;
const HEALTH_TERMS = /\b(health|fitness|workout|sleep|diet|exercise|energy|gym|walk)\b/i;
const PRODUCTIVITY_TERMS = /\b(productive|routine|schedule|task|focus|time|overwhelmed|priority)\b/i;
const LEARNING_TERMS = /\b(learn|study|course|skill|read|practice|education|class)\b/i;
const DO_MORE_TERMS = /\b(should i do more|do more|take on more|add more|push harder|work harder|more tasks|more goals)\b/i;

function clampConfidence(value: number): number {
  return Math.max(0.25, Math.min(0.86, Number(value.toFixed(2))));
}

function classifyDecisionType(question: string): DecisionType {
  if (CAREER_TERMS.test(question)) return "career";
  if (HEALTH_TERMS.test(question)) return "health";
  if (PRODUCTIVITY_TERMS.test(question)) return "productivity";
  if (LEARNING_TERMS.test(question)) return "learning";
  return "personal";
}

function contextUsed(context: AIContext): string[] {
  return [
    "life score",
    context.activeGoals.length ? "active goal summaries" : "",
    context.activeHabits.length ? "active habit summaries" : "",
    context.activeTasks.length ? "active task summaries" : "",
    context.last7Days.length ? "recent trend summaries" : "",
    context.lifeAreaScores.length ? "life area scores" : "",
    context.latestReview ? "latest review summary" : ""
  ].filter(Boolean);
}

function recentTrend(context: AIContext): "improving" | "declining" | "flat" | "unknown" {
  if (context.last7Days.length < 2) return "unknown";
  const first = context.last7Days[0]?.dayScore ?? 0;
  const last = context.last7Days[context.last7Days.length - 1]?.dayScore ?? 0;
  const delta = last - first;
  if (delta >= 8) return "improving";
  if (delta <= -8) return "declining";
  return "flat";
}

function titleList(items: Array<{ title: string }>, fallback: string): string {
  return items.length ? items.slice(0, 2).map((item) => item.title).join(", ") : fallback;
}

function baseAnalysisFromContext(
  context: AIContext,
  question: string,
  lifeScore: number,
  decisionType: DecisionType
): DecisionAnalysis {
  const activeGoalText = titleList(context.activeGoals, "your current direction");
  const activeHabitText = titleList(context.activeHabits, "your daily consistency");
  const activeTaskText = titleList(context.activeTasks, "your next actions");
  const trend = recentTrend(context);
  const hasData = context.activeGoals.length + context.activeHabits.length + context.activeTasks.length + context.last7Days.length;
  const confidence = clampConfidence(0.42 + Math.min(0.28, hasData * 0.035) + (lifeScore > 0 ? 0.08 : 0));

  const commonPros = [
    `It can be useful if it supports ${activeGoalText}.`,
    `It becomes safer if you can test it through ${activeTaskText}.`
  ];
  const commonCons = [
    "It may create friction if it competes with today's core execution.",
    "The signal is weaker if NEXUS does not yet have enough recent history."
  ];
  const commonRisks = [
    "Overcommitting before a small test could increase overwhelm.",
    "Treat this as planning guidance, not professional advice."
  ];
  const commonSteps = [
    "Run a small reversible test before committing.",
    "Connect the choice to one task, habit, or goal.",
    "Review the result tonight so NEXUS has better local signal."
  ];

  if (decisionType === "career") {
    return {
      summary: "This looks like a career decision, so alignment with goals and learning momentum matters most.",
      contextUsed: contextUsed(context),
      pros: [...commonPros, "A career move can compound if it builds a visible skill or opportunity pipeline."],
      cons: [...commonCons, "It may distract from current commitments if the next step is vague."],
      risks: [...commonRisks, "Avoid treating one opportunity as guaranteed."],
      recommendation: "Lean toward a small action that increases optionality, such as one application, one outreach, or one portfolio step.",
      confidence,
      reasoning: `Your current local score is ${lifeScore}/1000, the recent trend is ${trend}, and the strongest decision signal is whether this supports ${activeGoalText}.`,
      nextSteps: ["Define the next career action in 20 minutes or less.", ...commonSteps.slice(1)],
      decisionType
    };
  }

  if (decisionType === "health") {
    return {
      summary: "This looks like a health or energy decision, so habit consistency and daily rhythm matter most.",
      contextUsed: contextUsed(context),
      pros: [...commonPros, `It may reinforce ${activeHabitText}.`],
      cons: [...commonCons, "A big change may fail if it ignores your current routine."],
      risks: [...commonRisks, "Do not treat this as medical guidance or a guaranteed health outcome."],
      recommendation: "Choose the gentlest consistent version first, then increase only after it feels repeatable.",
      confidence,
      reasoning: `Your local habit summaries and rhythm signal suggest the best health choice is the one you can repeat without disrupting the rest of the day.`,
      nextSteps: ["Pick one health action that takes 10-20 minutes.", "Protect the critical habit first.", "Track how your energy feels in the next review."],
      decisionType
    };
  }

  if (decisionType === "productivity") {
    return {
      summary: "This looks like a productivity decision, so task load and priority focus matter most.",
      contextUsed: contextUsed(context),
      pros: [...commonPros, "A focused choice can reduce decision fatigue today."],
      cons: [...commonCons, "Adding another system or commitment may hide the real bottleneck."],
      risks: [...commonRisks, "Do not optimize the routine more than the actual execution."],
      recommendation: "Prioritize the option that makes today's top task easier to complete.",
      confidence,
      reasoning: `Your active task summaries point to ${activeTaskText}. The wise move is the one that lowers friction around those actions.`,
      nextSteps: ["Choose one top task.", "Remove or defer one low-impact item.", "End the day with a short review."],
      decisionType
    };
  }

  if (decisionType === "learning") {
    return {
      summary: "This looks like a learning decision, so skill compounding and goal alignment matter most.",
      contextUsed: contextUsed(context),
      pros: [...commonPros, "Learning can compound if it turns into a repeated practice habit."],
      cons: [...commonCons, "Passive learning may feel productive without moving a goal forward."],
      risks: [...commonRisks, "Avoid buying time or tools before defining the practice loop."],
      recommendation: "Choose the learning path only if you can turn it into a small recurring practice tied to a goal.",
      confidence,
      reasoning: `The best learning signal is whether this supports ${activeGoalText} and can become a repeatable habit.`,
      nextSteps: ["Define one practice session.", "Link it to a goal.", "Review progress after three sessions."],
      decisionType
    };
  }

  return {
    summary: "This looks like a personal decision, so the safest path is a balanced, reversible next step.",
    contextUsed: contextUsed(context),
    pros: commonPros,
    cons: commonCons,
    risks: commonRisks,
    recommendation: "Do the smallest version that creates information without locking you into a major commitment.",
    confidence,
    reasoning: `Your local NEXUS context suggests a ${trend} trend with a Life Score of ${lifeScore}/1000. The best answer is the one that preserves stability while creating clear feedback.`,
    nextSteps: commonSteps,
    decisionType
  };
}

function sanitizeQuestion(question: string): string {
  return redactSensitiveText(question).replace(/\s+/g, " ").trim().slice(0, 500);
}

export function runDecisionAnalysisFromContext(
  context: AIContext,
  question: string,
  lifeScore: number = context.today.dayScore
): DecisionAnalysis {
  const safeQuestion = sanitizeQuestion(question);
  const decisionType = classifyDecisionType(safeQuestion);
  const analysis = baseAnalysisFromContext(context, safeQuestion, lifeScore, decisionType);
  const checked = safetyCheckOutput(validateAgentOutput(createAgentOutput({
    type: "decision",
    title: "Decision Safety Check",
    message: [
      safeQuestion,
      analysis.summary,
      analysis.recommendation,
      analysis.reasoning,
      ...analysis.pros,
      ...analysis.cons,
      ...analysis.risks,
      ...analysis.nextSteps
    ].join(" "),
    recommendations: analysis.nextSteps,
    confidence: analysis.confidence,
    sourceAgent: "decision-engine"
  })));

  if (checked.safetyStatus === "blocked") {
    return {
      summary: checked.message,
      contextUsed: ["safe local context"],
      pros: [],
      cons: [],
      risks: ["NEXUS blocked this response for safety."],
      recommendation: checked.message,
      confidence: 1,
      reasoning: "The request or generated guidance matched a blocked safety category.",
      nextSteps: checked.recommendations,
      decisionType
    };
  }

  return analysis;
}

export function runDecisionAnalysis(
  state: NexusLocalState,
  question: string
): DecisionAnalysis {
  const context = buildConsentFilteredAIContext(state, state.aiConsent);
  const lifeScore = calculateNexusLifeScore(state).score;
  const burnoutRisk = calculateBurnoutRisk(state);
  const analysis = runDecisionAnalysisFromContext(context, question, lifeScore);

  if (DO_MORE_TERMS.test(question) && burnoutRisk.score >= 31) {
    return {
      ...analysis,
      summary: "This decision touches your current capacity, so balance matters more than intensity.",
      risks: [
        "Current overload signals suggest doing more may reduce consistency.",
        ...analysis.risks
      ].slice(0, 4),
      recommendation: burnoutRisk.level === "high" || burnoutRisk.level === "critical"
        ? "Do not add more volume today. Reduce to the top 3 actions and protect one small habit."
        : "Add more only after you simplify today's plan and complete the highest priority item.",
      confidence: Math.max(analysis.confidence, 0.72),
      reasoning: `${analysis.reasoning} Burnout risk is ${burnoutRisk.level} (${burnoutRisk.score}/100), so the safer move is to protect consistency before increasing volume.`,
      nextSteps: [
        "Reduce tasks to top 3.",
        "Protect one small habit.",
        "Review capacity tonight."
      ]
    };
  }

  return analysis;
}
