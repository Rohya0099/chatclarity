const { callClaudeJson, models } = require("../lib/anthropic-client");

const LABELS = [
  [20, "Not interested"],
  [40, "Curious"],
  [60, "Interested"],
  [80, "Very interested"],
  [100, "They like you"]
];

function expectedLabel(score) {
  const value = Number(score);
  return LABELS.find(([max]) => value <= max)[1];
}

async function qualityJudge({ analysis, score, replies, attempt }) {
  const system = [
    "You are Agent 6, the Quality Judge for an AI Relationship Intelligence product.",
    "Validate deep analysis, score calibration, and reply strategy.",
    "Check: score matches evidence, label matches score, confidence is not too high for weak evidence, replies match language style, replies answer the last message, no manipulation or pressure, red flags are not ignored, explanation is specific, psychology_read can be specific, recommended_reply exists and is valid.",
    "Also calculate analysis confidence based on: message count, signal strength, ambiguity, and evidence quality.",
    "Return strict JSON with exactly this shape: {\"pass\":boolean,\"refine_hint\":\"string|null\",\"issues\":[\"string\"],\"fallback\":boolean,\"analysis_confidence\":0.0}.",
    "Do not include markdown, comments, explanations outside JSON, or extra fields."
  ].join("\n");

  return callClaudeJson({
    model: models.sonnet,
    system,
    user: JSON.stringify({
      analysis,
      score,
      replies,
      attempt,
      required_schema: {
        pass: true,
        refine_hint: null,
        issues: [],
        fallback: false,
        analysis_confidence: 0.0
      }
    }),
    mock: () => {
      const issues = [];
      const hasReplies = replies && replies.replies && ["bold", "playful", "safe"].every((key) => typeof replies.replies[key] === "string" && replies.replies[key].length > 0);
      const validRecommended = replies && ["bold", "playful", "safe"].includes(replies.recommended_reply);
      const validStrategy = replies && replies.reply_strategy && typeof replies.reply_strategy.why_this_works === "string" && Array.isArray(replies.reply_strategy.avoid);
      const validScore = score && Number.isFinite(score.score) && score.score >= 0 && score.score <= 100;
      const validLabel = validScore && score.label === expectedLabel(score.score);
      const validExplanation = score && typeof score.explanation === "string" && score.explanation.length > 20;
      const validBreakdown = score && score.score_breakdown && ["attraction_signals", "effort_balance", "momentum", "risk_penalty", "confidence_adjustment"].every((key) => Number.isFinite(Number(score.score_breakdown[key])));
      const validSignals = analysis && Array.isArray(analysis.signals) && analysis.signals.every((signal) => (
        typeof signal.type === "string"
        && typeof signal.evidence === "string"
        && Number.isFinite(Number(signal.weight))
        && Number(signal.weight) >= 0
        && Number(signal.weight) <= 1
        && typeof signal.interpretation === "string"
      ));
      const hasDeepFields = analysis
        && analysis.emotional_investment
        && analysis.conversation_momentum
        && analysis.attachment_clue
        && Array.isArray(analysis.red_flags)
        && Array.isArray(analysis.green_flags)
        && Array.isArray(analysis.weak_areas);

      if (!hasReplies) issues.push("missing_or_invalid_replies");
      if (!validRecommended) issues.push("missing_recommended_reply");
      if (!validStrategy) issues.push("missing_reply_strategy");
      if (!validScore) issues.push("invalid_score");
      if (!validLabel) issues.push("label_does_not_match_score");
      if (!validBreakdown) issues.push("missing_score_breakdown");
      if (!validExplanation) issues.push("generic_or_missing_explanation");
      if (!validSignals) issues.push("signals_missing_interpretation_or_invalid_weight");
      if (!hasDeepFields) issues.push("missing_deep_analysis_fields");
      if (analysis && analysis.confidence > 0.55 && analysis.signals && analysis.signals.some((signal) => signal.type === "one_sided")) {
        issues.push("confidence_too_high_for_one_sided_chat");
      }
      if (analysis && Array.isArray(analysis.red_flags) && analysis.red_flags.length && score && score.score > 45) {
        issues.push("red_flags_not_reflected_in_score");
      }

      // Calculate analysis confidence
      const signalCount = analysis.signals ? analysis.signals.length : 0;
      const signalStrength = signalCount > 0 
        ? analysis.signals.reduce((total, s) => total + s.weight, 0) / signalCount 
        : 0;
      const hasRedFlags = analysis.red_flags && analysis.red_flags.length > 0;
      const hasWeakAreas = analysis.weak_areas && analysis.weak_areas.length > 0;
      const hasOneSided = analysis.signals && analysis.signals.some(s => s.type === "one_sided");
      
      let confidence = analysis.confidence || 0.5;
      confidence = Math.max(0, Math.min(1, confidence));
      
      // Adjust confidence based on analysis quality
      if (signalCount >= 5 && signalStrength >= 0.5 && !hasOneSided) confidence = Math.min(confidence + 0.1, 0.95);
      if (signalCount < 3 || hasWeakAreas) confidence = Math.max(confidence - 0.1, 0.2);
      if (hasRedFlags) confidence = Math.min(confidence, 0.7);
      if (hasOneSided) confidence = Math.min(confidence, 0.55);
      
      const pass = issues.length === 0;
      return {
        pass,
        refine_hint: pass ? null : `Fix: ${issues.join(", ")}.`,
        issues,
        fallback: !pass && attempt >= 3,
        analysis_confidence: Number(confidence.toFixed(2))
      };
    }
  });
}

module.exports = qualityJudge;
