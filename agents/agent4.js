const { callClaudeJson, models } = require("./claude-client");

const NEGATIVE_TYPES = new Set([
  "avoidance",
  "delayed_commitment",
  "dry_replies",
  "mixed_signals",
  "respect_level",
  "ghosting_risk",
  "overinvestment",
  "one_sided"
]);

function labelForScore(score) {
  if (score <= 20) return "Not interested";
  if (score <= 40) return "Curious";
  if (score <= 60) return "Interested";
  if (score <= 80) return "Very interested";
  return "They like you";
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function scoreFromAnalysis(analysis) {
  const signals = Array.isArray(analysis.signals) ? analysis.signals : [];
  const positiveSignals = signals.filter((signal) => !NEGATIVE_TYPES.has(signal.type));
  const negativeSignals = signals.filter((signal) => NEGATIVE_TYPES.has(signal.type));
  const confidence = Number(analysis.confidence || 0.45);
  const investment = analysis.emotional_investment || {};
  const momentum = analysis.conversation_momentum || {};
  const redFlags = Array.isArray(analysis.red_flags) ? analysis.red_flags : [];
  const greenFlags = Array.isArray(analysis.green_flags) ? analysis.green_flags : [];
  const weakAreas = Array.isArray(analysis.weak_areas) ? analysis.weak_areas : [];
  const confidenceFactors = analysis.confidence_factors || {};
  const conversationHealth = analysis.conversation_health || {};
  const ghostingRisk = analysis.ghosting_risk || {};
  const hasTrust = signals.some((signal) => ["emotional_trust", "vulnerability"].includes(signal.type));
  const hasFriendship = signals.some((signal) => signal.type === "friendship_comfort");
  const hasExplicitFlirting = signals.some((signal) => signal.type === "flirting");
  const hasFlirting = hasExplicitFlirting || (signals.some((signal) => signal.type === "teasing") && !hasFriendship);
  const hasDry = signals.some((signal) => signal.type === "dry_replies");
  const hasAvoidance = signals.some((signal) => signal.type === "avoidance" || signal.type === "delayed_commitment");
  const hasOneSided = signals.some((signal) => signal.type === "one_sided");

  const positiveAverage = positiveSignals.length
    ? positiveSignals.reduce((total, signal) => total + Number(signal.weight || 0), 0) / positiveSignals.length
    : confidence * 0.65;
  const negativeAverage = negativeSignals.length
    ? negativeSignals.reduce((total, signal) => total + Number(signal.weight || 0.35), 0) / negativeSignals.length
    : 0;

  let attractionSignals = positiveAverage * 54 + Math.min(positiveSignals.length, 6) * 5 - negativeSignals.length * 4;
  if (hasFlirting) attractionSignals += 14;
  if (hasTrust) attractionSignals += 5;
  if (hasFriendship && !hasFlirting) attractionSignals -= 14;
  attractionSignals = Math.max(12, Math.min(84, attractionSignals));

  let effortBalance = 0;
  if (investment.balance === "other_person_invested") effortBalance = 12;
  else if (investment.balance === "balanced") effortBalance = 7;
  else if (investment.balance === "user_overinvested") effortBalance = -10;
  else effortBalance = -2;

  let momentumScore = 0;
  if (momentum.level === "rising") momentumScore = 12;
  else if (momentum.level === "stable") momentumScore = 4;
  else if (momentum.level === "dropping") momentumScore = -12;
  else momentumScore = -4;

  let riskPenalty = redFlags.length * -10 + weakAreas.length * -2 - negativeAverage * 8;
  if (hasDry && hasAvoidance) riskPenalty -= 8;
  else if (hasDry) riskPenalty -= 2;
  if (signals.some((signal) => signal.type === "delayed_commitment")) riskPenalty -= 4;
  if (hasOneSided) riskPenalty -= 16;
  if (greenFlags.length >= 3) riskPenalty += 4;

  const confidenceAdjustment = (confidence - 0.5) * 20
    + ((Number(confidenceFactors.message_count_score || 50) - 50) / 10)
    + ((Number(confidenceFactors.signal_strength_score || 50) - 50) / 12)
    + ((Number(confidenceFactors.ocr_quality_score || 70) - 70) / 15);
  let rawScore = attractionSignals + effortBalance + momentumScore + riskPenalty + confidenceAdjustment;

  const hasStrongEvidence = positiveSignals.filter((signal) => Number(signal.weight || 0) >= 0.7).length >= 3
    && (momentum.level === "rising" || investment.balance === "other_person_invested" || investment.balance === "balanced");
  const hasFuture = signals.some((signal) => signal.type === "future_planning" || signal.type === "future_reference");
  const mixedSignals = weakAreas.some((area) => /mixed/i.test(area)) || (positiveSignals.length > 0 && negativeSignals.length > 0);

  if (!hasStrongEvidence && !hasFlirting) rawScore = Math.min(rawScore, 78);
  if (!hasFuture && !hasFlirting && !hasTrust) rawScore = Math.min(rawScore, 68);
  if (hasDry && hasAvoidance) rawScore = Math.min(rawScore, 52);
  if (mixedSignals) rawScore = Math.min(rawScore, 66);
  if (investment.balance === "user_overinvested") rawScore = Math.min(rawScore, 48);
  if (hasFriendship && !hasFlirting) rawScore = Math.min(rawScore, 40);
  if (redFlags.length) rawScore = Math.min(rawScore, 45);
  if (hasOneSided) rawScore = Math.min(rawScore, 25);
  if (ghostingRisk.level === "high" && hasAvoidance) rawScore = Math.min(rawScore, 42);
  if (conversationHealth.score && conversationHealth.score < 30) rawScore = Math.min(rawScore, 35);
  if (hasFlirting && confidence >= 0.62 && !redFlags.length) rawScore = Math.max(rawScore, 60);
  if (hasTrust && conversationHealth.score >= 65 && !redFlags.length && !hasAvoidance) rawScore = Math.max(rawScore, 48);
  if (hasFriendship && !hasFlirting && !redFlags.length) rawScore = Math.max(rawScore, 24);
  if (!redFlags.length && !hasOneSided) rawScore = Math.max(rawScore, hasDry && hasAvoidance ? 16 : 20);
  if (hasStrongEvidence && hasFuture && confidence >= 0.72 && !redFlags.length && !hasFriendship) rawScore = Math.max(rawScore, 62);
  if (hasFriendship && !hasExplicitFlirting) rawScore = Math.min(rawScore, 40);
  if (rawScore < 12 && !redFlags.some((flag) => /disrespect|pressure|abuse|threat|coerc/i.test(String(flag)))) {
    rawScore = hasDry && hasAvoidance ? 14 : 18;
  }

  const score = clampScore(rawScore);
  const label = labelForScore(score);
  const explanation = score >= 61
    ? "The other person shows meaningful positive signals, but the score stays calibrated to the actual evidence."
    : score >= 41
      ? "There is some interest, but effort, certainty, or commitment is still not strong enough for a high read."
      : "The available evidence is weak, dry, one-sided, or mixed, so the safest interpretation is cautious.";

  return {
    score,
    label,
    explanation,
    analysis_confidence: Number((analysis.confidence_score || confidence * 100).toFixed(0)),
    confidence_level: confidence >= 0.7 ? "high" : confidence >= 0.5 ? "moderate" : "low",
    confidence_factors: {
      message_count: Number(confidenceFactors.message_count_score || signals.length),
      signal_strength: Number(confidenceFactors.signal_strength_score || Math.round(positiveAverage * 100)),
      ocr_quality: Number(confidenceFactors.ocr_quality_score || 70),
      ambiguity: redFlags.length > 0 || weakAreas.length > 0 ? "high" : "low",
      evidence_quality: hasStrongEvidence ? "strong" : hasFuture ? "moderate" : "weak"
    },
    conversation_health_score: Number.isFinite(Number(conversationHealth.score))
      ? Number(conversationHealth.score)
      : Math.max(0, Math.min(100, Math.round(70 + positiveSignals.length * 4 - negativeSignals.length * 8 - redFlags.length * 10 + (confidence - 0.5) * 15))),
    score_breakdown: {
      attraction_signals: clampScore(attractionSignals),
      effort_balance: Math.round(effortBalance),
      momentum: Math.round(momentumScore),
      risk_penalty: Math.round(riskPenalty),
      confidence_adjustment: Math.round(confidenceAdjustment)
    }
  };
}

async function scorer(analysis) {
  return callClaudeJson({
    model: models.sonnet,
    system: "Convert deep relationship analysis into a calibrated 0-100 score, exact label, explanation, and score_breakdown. Do not over-score weak or mixed evidence.",
    user: JSON.stringify(analysis),
    forceMock: true,
    mock: () => scoreFromAnalysis(analysis)
  });
}

module.exports = scorer;
