require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

function createSupabaseClient() {
  if (process.env.MOCK_SUPABASE !== "false") return null;
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function saveHistoryAsync({ userId, card, analysis }, { contextStore, supabase } = {}) {
  const entry = {
    at: new Date().toISOString(),
    score: card.score,
    label: card.label,
    analysis_summary: card.explanation || analysis.summary
  };

  if (contextStore) {
    contextStore.appendHistory(userId, entry).catch(() => {});
  }

  if (supabase) {
    supabase.from("analysis_history").insert({ user_id: userId, result: card }).then(() => {}).catch(() => {});
  }
}

function signalTypes(analysis) {
  return new Set((analysis.signals || []).map((signal) => signal.type));
}

function buildPsychologyRead({ analysis, score }) {
  const types = signalTypes(analysis);
  const momentum = analysis.conversation_momentum || {};
  const investment = analysis.emotional_investment || {};
  const futureIntent = analysis.future_intent || {};
  const ghostingRisk = analysis.ghosting_risk || {};
  const hasFutureSignal = types.has("future_reference") || types.has("future_planning");
  const hasTeasingSignal = types.has("playful_teasing") || types.has("teasing");

  if (score.score >= 61) {
    return [
      hasFutureSignal
        ? "They are keeping the conversation connected to a real future plan."
        : "They show warmth, though the next step still needs clearer commitment.",
      hasTeasingSignal
        ? "Their teasing is a positive sign because it adds comfort and flirt energy."
        : "Their tone is positive, but less openly playful than a high-flirt exchange.",
      futureIntent.plans
        ? "They reference the future in a way that gives the interaction somewhere real to go."
        : types.has("agreement_to_plan")
          ? "They do not reject the plan; they leave room for it to happen."
          : "The interest is visible, but the plan still needs a firmer yes.",
      momentum.level === "rising"
        ? "The conversation has upward momentum, so a specific next move makes sense."
        : "A confident, relaxed follow-up is the best move here."
    ];
  }

  if (score.score >= 41) {
    return [
      "They are engaging enough to continue, but the intent is not fully clear yet.",
      types.has("question_asking")
        ? "Their question keeps the exchange alive and shows some curiosity."
        : "They are replying, but not driving the conversation strongly.",
      hasFutureSignal
        ? "The future reference helps, but it still feels tentative."
        : "There is no strong future reference from them, so avoid assuming commitment.",
      ghostingRisk.level === "high"
        ? "Ghosting risk is elevated, so let their next effort tell you more than another push from you."
        : investment.balance === "user_overinvested"
          ? "You are investing more visibly, so let them add effort before escalating."
          : "Use a low-pressure reply that makes it easy for them to invest more."
    ];
  }

  return [
    "Their replies are short or low-investment, so attraction is uncertain.",
    "There are not enough strong signals to justify a bold interpretation yet.",
    "The safest read is curiosity at most, not clear romantic intent.",
    ghostingRisk.level === "high"
      ? "Ghosting risk is high, so pulling back is wiser than trying to force momentum."
      : investment.balance === "user_overinvested"
      ? "You currently hold more emotional investment, so pulling back is safer than pushing."
      : "Keep the next message simple and watch whether they add effort."
  ];
}

function buildPersonalityRead({ analysis, score }) {
  const types = signalTypes(analysis);
  const initiative = analysis.initiative_balance || {};
  const responseEffort = analysis.response_effort || {};

  if (score.score >= 61 && (types.has("playful_teasing") || types.has("teasing"))) {
    return "They are playful but slightly cautious in committing. They engage, but keep some uncertainty.";
  }

  if (initiative.maintained_by === "other_person" && responseEffort.depth === "high") {
    return "They are putting real effort into the exchange and helping carry the conversation. Their style feels engaged, not just polite.";
  }

  if (score.score >= 41) {
    return "They seem open to conversation but measured with their effort. They may need a little more comfort before committing.";
  }

  return "They come across reserved or low-investment in this exchange. Their style is brief, so interest should be read cautiously.";
}

async function delivery({ userId, plan, analysis, score, replies }, deps = {}) {
  const supabase = deps.supabase || createSupabaseClient();
  const isFree = plan !== "pro";
  
  // Calculate confidence percentage
  const analysisConfidence = score.analysis_confidence || Math.round((analysis.confidence || 0.5) * 100);
  const hasLowConfidence = analysisConfidence < 60;
  
  // Build confidence notice
  const confidenceNotice = hasLowConfidence
    ? "Confidence score is below 60%. This analysis should be interpreted with caution."
    : "Confidence score meets minimum threshold for reliable interpretation.";
  
  const card = {
    score: score.score,
    label: score.label,
    explanation: score.explanation,
    confidence_percentage: analysisConfidence,
    confidence_level: score.confidence_level || (analysisConfidence >= 70 ? "high" : analysisConfidence >= 50 ? "moderate" : "low"),
    confidence_factors: score.confidence_factors || {},
    confidence_notice: confidenceNotice,
    analysis_confidence: analysis.confidence || 0.5,
    conversation_health_score: score.conversation_health_score || 50,
    conversation_health_level: analysis.conversation_health?.level || (score.conversation_health_score >= 70 ? "healthy" : score.conversation_health_score >= 40 ? "cautious" : "concerning"),
    conversation_health_summary: analysis.conversation_health?.summary || "",
    psychology_read: buildPsychologyRead({ analysis, score }),
    personality_read: buildPersonalityRead({ analysis, score }),
    intent: analysis.intent || "unclear",
    summary: analysis.summary || score.explanation,
    replies: replies.replies,
    recommended_reply: replies.recommended_reply || "safe",
    reply_strategy: replies.reply_strategy || {},
    actionable_insights: replies.actionable_insights || {},
    signals: analysis.signals,
    emotional_investment: analysis.emotional_investment || {},
    conversation_momentum: analysis.conversation_momentum || {},
    attachment_clue: analysis.attachment_clue || {},
    initiative_balance: analysis.initiative_balance || {},
    response_effort: analysis.response_effort || {},
    future_intent: analysis.future_intent || {},
    ghosting_risk: analysis.ghosting_risk || { score: 50, level: "medium" },
    red_flags: analysis.red_flags || [],
    green_flags: analysis.green_flags || [],
    weak_areas: analysis.weak_areas || [],
    score_breakdown: score.score_breakdown || {},
    share_card: {
      title: `${score.label} (${score.score}/100)`,
      subtitle: score.explanation,
      watermark: isFree ? "AI Attract" : "",
      generated_at: new Date().toISOString()
    },
    has_low_confidence: hasLowConfidence
  };

  await saveHistoryAsync({ userId, card, analysis }, { contextStore: deps.contextStore, supabase });

  return card;
}

module.exports = delivery;
