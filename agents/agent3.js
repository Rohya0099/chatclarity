const { callClaudeJson, models } = require("../lib/anthropic-client");

const SHORT_REPLY_RE = /^(ok|okay|hmm|hm|k|fine|sure|maybe|busy|idk|lol|haha|achha|acha|theek|ठीक|हो|बरं|seri)\.?$/i;
const FUTURE_RE = /\b(friday|tomorrow|weekend|later|tonight|free|plan|meet|coffee|call|date|udya|nalaiku|paakalam|bhetu|भेट|उद्या|शुक्र|कल|फ्री)\b/i;
const TEASE_RE = /\b(haha|lol|smooth|confident|attitude|boring vibes|cute|funny|pagal|smart|tease|छान|खूप|romba)\b/i;
const WARM_RE = /\b(same|nice|sweet|enjoyed|miss|good|cute|fun|easy to talk|achha|acha|love|like|छान|आवडल|मस्त)\b/i;
const FLIRT_RE = /\b(tease|teasing|smooth|cute|compliment|compliments|impress me|make it too easy|playful|challenge|flirt|blush|you are trouble|you'?re trouble|i like compliments from you)\b|[😏😉😊]/iu;
const EMOTIONAL_TRUST_RE = /\b(that means a lot|you make my day better|one of the few people who listens|few people who listen|i trust you|thank you for listening|i do not say this to many people|i don't say this to many people|honestly|vulnerable|opened up|personal|safe with you)\b/i;
const FRIENDSHIP_RE = /\b(movie night|tradition|inside joke|same snacks|hang out|catch up|activity|activities|comfortable|comfortably|friend|friends|regular|again this week|as last time|our thing)\b/i;
const AVOID_RE = /\b(busy|not sure|maybe|let'?s see|dekhte|baghu|paakalam|later|another time|idk|depends|can't|cannot|not now)\b/i;
const DISRESPECT_RE = /\b(shut up|stupid|idiot|hate you|pressur|force|send pics|prove it|manipulat|abuse|threat|गप्प|मूर्ख)\b/i;
const VALIDATION_RE = /\b(really|sure\?|why me|you mean it|do you like|miss me|how much|seriously)\b/i;

function textOf(turn) {
  return turn ? String(turn.text || "") : "";
}

function lowerText(turn) {
  return textOf(turn).toLowerCase();
}

function speakerTurns(turns, speaker) {
  return turns.filter((turn) => turn.speaker === speaker);
}

function averageLength(turns) {
  if (!turns.length) return 0;
  return turns.reduce((total, turn) => total + textOf(turn).length, 0) / turns.length;
}

function countQuestions(turns) {
  return turns.filter((turn) => textOf(turn).includes("?")).length;
}

function firstTurn(turns, predicate) {
  return turns.find((turn) => predicate(lowerText(turn), turn));
}

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function isNoisyEvidence(value) {
  const text = String(value || "").trim();
  if (!text) return true;
  if (/^(?:speaker a turns|speaker b has|the chat has enough|not enough final response|no clear intent evidence)/i.test(text)) return false;
  const letters = (text.match(/\p{L}/gu) || []).length;
  const numbers = (text.match(/\p{N}/gu) || []).length;
  const symbols = (text.match(/[^\p{L}\p{N}\s:.,!?'"@/()-]/gu) || []).length;
  const scriptCount = [
    /[A-Za-z]/.test(text),
    /[\u0900-\u097F]/.test(text),
    /[\u0B80-\u0BFF]/.test(text),
    /[\u0C00-\u0C7F]/.test(text),
    /[\u0C80-\u0CFF]/.test(text),
    /[\u0D00-\u0D7F]/.test(text),
    /[\u0980-\u09FF]/.test(text),
    /[\u0A80-\u0AFF]/.test(text),
    /[\u0A00-\u0A7F]/.test(text),
    /[\u0600-\u06FF]/.test(text)
  ].filter(Boolean).length;
  const lower = text.toLowerCase();
  if (/\b(whatsapp|chats|search|unread|favourites|type a message|taskbar|chrome|edge|eng\s*\d*)\b/i.test(lower)) return true;
  if (/^\d+\s+\d{1,2}[:.]\d{2}\s?(?:am|pm|\d|\))?$/i.test(text)) return true;
  if (scriptCount >= 3 && text.length < 32) return true;
  if (symbols / Math.max(text.length, 1) > 0.3) return true;
  if (numbers > letters * 1.4 && letters < 5) return true;
  if (letters < 2 && !/^(u\?|ok|hi|hlo|hm|hmm|k)$/i.test(text)) return true;
  return false;
}

function timingInsights(timing_context) {
  const value = String(timing_context || "");
  const hasTiming = value.length > 0;
  return {
    hasTiming,
    quick: /quick reply/i.test(value),
    longGap: /long reply gap/i.test(value),
    lateNight: /late-night/i.test(value),
    note: value
  };
}

function normalizeUserContext(user_context) {
  if (!user_context || typeof user_context !== "object") {
    return {
      i_am: "Prefer not to say",
      other_person: "Prefer not to say",
      goal: "Know interest",
      relationship_stage: "New chat",
      source: "text",
      ocr_quality_score: null
    };
  }

  return {
    i_am: user_context.i_am || "Prefer not to say",
    other_person: user_context.other_person || "Prefer not to say",
    goal: user_context.goal || "Know interest",
    relationship_stage: user_context.relationship_stage || "New chat",
    source: user_context.source || "text",
    ocr_quality_score: Number.isFinite(Number(user_context.ocr_quality_score))
      ? Number(user_context.ocr_quality_score)
      : null
  };
}

function calculateInitiativeBalance(aTurns, bTurns) {
  const aStarted = aTurns.reduce((total, turn, index) => total + (index === 0 ? 1.5 : textOf(turn).length > 28 ? 1 : 0), 0);
  const bStarted = bTurns.reduce((total, turn, index) => total + (index === 0 ? 1.5 : textOf(turn).length > 28 ? 1 : 0), 0);
  const aMaintained = aTurns.reduce((total, turn) => total + (textOf(turn).length > 22 ? 1 : 0.5) + (textOf(turn).includes("?") ? 0.75 : 0), 0);
  const bMaintained = bTurns.reduce((total, turn) => total + (textOf(turn).length > 22 ? 1 : 0.5) + (textOf(turn).includes("?") ? 0.75 : 0), 0);
  const totalStarted = Math.max(1, aStarted + bStarted);
  const totalMaintained = Math.max(1, aMaintained + bMaintained);
  const startedBy = aStarted > bStarted + 0.75 ? "user" : bStarted > aStarted + 0.75 ? "other_person" : "balanced";
  const maintainedBy = aMaintained > bMaintained + 1 ? "user" : bMaintained > aMaintained + 1 ? "other_person" : "balanced";

  return {
    user_start_percentage: Math.round((aStarted / totalStarted) * 100),
    other_person_start_percentage: Math.round((bStarted / totalStarted) * 100),
    user_maintain_percentage: Math.round((aMaintained / totalMaintained) * 100),
    other_person_maintain_percentage: Math.round((bMaintained / totalMaintained) * 100),
    started_by: startedBy,
    maintained_by: maintainedBy,
    summary: startedBy === "user" && maintainedBy === "user"
      ? "You are carrying both the start and the maintenance of the conversation."
      : startedBy === "other_person" && maintainedBy === "other_person"
        ? "They are helping start and sustain the conversation."
        : "Initiative is reasonably shared, even if one side is slightly more active.",
    explanation: maintainedBy === "user"
      ? "You are doing more of the work to keep the exchange moving."
      : maintainedBy === "other_person"
        ? "They are helping keep the conversation alive with their own effort."
        : "Neither side is overwhelmingly carrying the interaction."
  };
}

function analyzeFutureIntent(text) {
  const futureKeywords = [
    /\b(friday|tomorrow|weekend|later|tonight|free|plan|meet|coffee|call|date|udya|nalaiku|paakalam|bhetu|भेट|उद्या|शुक्र|कल|फ्री)/i,
    /\b(let'?s|how about|why don'?t|should we|wanna|gonna)/i,
    /\b(suggest|propose|recommend|plan|schedule|fix|decide)/i,
    /\b(available|free|busy|schedule|timing)/i,
    /\b(reconnect|catch up|reconnect)/i
  ];
  
  let score = 0;
  let matches = [];
  futureKeywords.forEach((pattern, index) => {
    const found = text.match(pattern);
    if (found) {
      score += (index + 1) * 0.15;
      matches = matches.concat(found);
    }
  });
  
  return {
    score: Math.min(1, score),
    hasFutureSignals: score > 0.3,
    keywordsFound: matches.slice(0, 5)
  };
}

function analyzeResponseEffort(turns) {
  const avgLength = averageLength(turns);
  const questionRatio = countQuestions(turns) / Math.max(turns.length, 1);
  const detailScore = Math.min(1, avgLength / 50 + questionRatio * 0.5);
  
  return {
    averageLength: Math.round(avgLength),
    questionRatio: Math.round(questionRatio * 100),
    detailLevel: detailScore >= 0.7 ? "detailed" : detailScore >= 0.4 ? "moderate" : "brief",
    effortScore: Math.round(detailScore * 100),
    summary: detailScore >= 0.7 
      ? "High effort - detailed responses with questions" 
      : detailScore >= 0.4 
        ? "Moderate effort - balanced responses" 
        : "Low effort - brief or答覆 responses"
  };
}

function detectAttachmentStyle(analysis) {
  const signals = analysis.signals || [];
  const hasTeasing = signals.some(s => s.type === "teasing" || s.type === "emotional_warmth");
  const hasAvoidance = signals.some(s => s.type === "avoidance" || s.type === "delayed_commitment");
  const hasDry = signals.some(s => s.type === "dry_replies");
  const hasFuture = signals.some(s => s.type === "future_planning");
  const hasWarmth = signals.some(s => s.type === "emotional_warmth");
  
  if (hasTeasing && !hasAvoidance && !hasDry) return { style: "secure", confidence: 0.82, reason: "Warm and engaged without hesitation" };
  if (hasAvoidance || (hasTeasing && hasAvoidance)) return { style: "avoidant", confidence: 0.74, reason: "Shows comfort but keeps commitment vague" };
  if (hasDry || (hasWarmth && hasAvoidance)) return { style: "anxious", confidence: 0.68, reason: "Effort imbalance with some warmth" };
  if (hasFuture && !hasAvoidance) return { style: "secure", confidence: 0.76, reason: "Future planning without hesitation" };
  return { style: "unknown", confidence: 0.32, reason: "Insufficient signal patterns detected" };
}

function calculateConversationHealth(analysis) {
  const signals = analysis.signals || [];
  const redFlags = analysis.red_flags || [];
  const confidence = analysis.confidence || 0.5;
  
  let score = 70;
  
  // Positive factors
  const positiveSignals = signals.filter(s => s.weight >= 0.6).length;
  score += positiveSignals * 4;
  
  // Negative factors
  const negativeTypes = ["dry_replies", "avoidance", "delayed_commitment", "one_sided", "respect_level"];
  const negativeSignals = signals.filter(s => negativeTypes.includes(s.type));
  score -= negativeSignals.length * 8;
  
  // Red flags penalty
  score -= redFlags.length * 10;
  
  // Confidence adjustment
  score += (confidence - 0.5) * 15;
  
  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    level: score >= 70 ? "healthy" : score >= 40 ? "cautious" : "concerning",
    factors: {
      positive: positiveSignals,
      negative: negativeSignals.length,
      redFlags: redFlags.length
    },
    summary: score >= 70 
      ? "Conversation shows healthy engagement patterns" 
      : score >= 40 
        ? "Conversation has mixed signals requiring attention" 
        : "Conversation shows concerning patterns"
  };
}

function calculateGhostingRisk(analysis) {
  const signals = analysis.signals || [];
  const redFlags = analysis.red_flags || [];
  
  let riskScore = 0.5; // Base risk
  
  signals.forEach(signal => {
    if (signal.type === "dry_replies") riskScore -= 0.15;
    if (signal.type === "avoidance") riskScore -= 0.2;
    if (signal.type === "delayed_commitment") riskScore -= 0.1;
    if (signal.type === "future_planning") riskScore += 0.12;
    if (signal.type === "emotional_warmth") riskScore += 0.08;
  });
  
  if (redFlags.length > 0) riskScore -= 0.1;
  
  riskScore = Math.max(0.1, Math.min(0.9, riskScore));
  
  let riskLevel = "medium";
  if (riskScore >= 0.65) riskLevel = "low";
  if (riskScore <= 0.35) riskLevel = "high";
  
  return {
    score: Math.round(riskScore * 100),
    level: riskLevel,
    reasons: []
  };
}

function buildFutureIntent(turns) {
  const combined = turns.map((turn) => textOf(turn)).join(" ");
  const futureReferences = turns
    .map((turn) => textOf(turn))
    .filter((text) => FUTURE_RE.test(text) || /\b(again|next|later|schedule|plan|meet|call|catch up)\b/i.test(text))
    .slice(0, 4);

  const plans = futureReferences.length;
  const meetups = futureReferences.filter((text) => /\b(meet|coffee|date|bhetu|call|catch up)\b/i.test(text)).length;
  const callbacks = futureReferences.filter((text) => /\b(again|later|next time|call you|text you)\b/i.test(text)).length;
  const score = Math.min(1, plans * 0.22 + meetups * 0.18 + callbacks * 0.12 + (combined.match(/\b(free|weekend|tomorrow|friday|tonight)\b/gi) || []).length * 0.06);

  return {
    score: Number(score.toFixed(2)),
    hasFutureSignals: score >= 0.3,
    plans,
    meetups,
    callbacks,
    future_references: futureReferences,
    explanation: futureReferences.length
      ? "There are visible future-facing references, which make the interaction more concrete."
      : "There are no strong future-facing references yet, so the read should stay cautious."
  };
}

function buildResponseEffort(turns) {
  const averageLengthChars = Math.round(averageLength(turns));
  const averageLengthWords = turns.length
    ? Math.round(turns.reduce((total, turn) => total + textOf(turn).split(/\s+/).filter(Boolean).length, 0) / turns.length)
    : 0;
  const questionRatio = countQuestions(turns) / Math.max(turns.length, 1);
  const detailScore = Math.min(1, averageLengthChars / 60 + averageLengthWords / 14 + questionRatio * 0.4);
  const engagementScore = Math.round(detailScore * 100);
  const depth = detailScore >= 0.7 ? "high" : detailScore >= 0.4 ? "medium" : "low";

  return {
    average_length_chars: averageLengthChars,
    average_length_words: averageLengthWords,
    question_ratio: Math.round(questionRatio * 100),
    depth,
    engagement_score: engagementScore,
    explanation: depth === "high"
      ? "Their replies have enough substance to feel emotionally present."
      : depth === "medium"
        ? "Their effort is real, but not deeply invested yet."
        : "Their effort stays brief, which limits certainty."
  };
}

function buildConversationHealth(signals, redFlags, confidence) {
  const positiveSignals = signals.filter((signal) => Number(signal.weight || 0) >= 0.6 && !["dry_replies", "avoidance", "delayed_commitment", "one_sided", "respect_level", "overinvestment"].includes(signal.type)).length;
  const hardNegativeSignals = signals.filter((signal) => ["avoidance", "delayed_commitment", "one_sided", "respect_level", "overinvestment"].includes(signal.type)).length;
  const drySignals = signals.filter((signal) => signal.type === "dry_replies").length;
  let score = 66 + positiveSignals * 6 - hardNegativeSignals * 9 - drySignals * 3 - redFlags.length * 12 + (confidence - 0.5) * 12;
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    score,
    level: score >= 70 ? "healthy" : score >= 40 ? "cautious" : "concerning",
    summary: score >= 70
      ? "The conversation shows healthy reciprocity and enough positive movement."
      : score >= 40
        ? "The conversation has mixed signals and should be handled carefully."
        : "The conversation shows weak reciprocity or risk patterns."
  };
}

function buildGhostingRisk(signals, redFlags, weakAreas) {
  let risk = 28;
  const reasons = [];
  const hasDry = signals.some((signal) => signal.type === "dry_replies");
  const hasAvoidance = signals.some((signal) => signal.type === "avoidance");
  const hasDelayed = signals.some((signal) => signal.type === "delayed_commitment");
  const hasOverinvestment = signals.some((signal) => signal.type === "overinvestment" || signal.type === "one_sided");
  const hasQuestions = signals.some((signal) => signal.type === "question_asking" || signal.type === "curiosity");
  const hasFuture = signals.some((signal) => signal.type === "future_planning");
  const hasTrust = signals.some((signal) => signal.type === "emotional_trust" || signal.type === "vulnerability");
  const hasFriendship = signals.some((signal) => signal.type === "friendship_comfort");
  const hasWarmth = signals.some((signal) => signal.type === "emotional_warmth" || signal.type === "flirting" || signal.type === "teasing");
  const repeatedDisengagement = weakAreas.filter((area) => /carrying|one-sided|commitment|plan|future|dry|short|gap/i.test(area)).length;

  signals.forEach((signal) => {
    if (signal.type === "avoidance") {
      risk += 16;
      reasons.push("They avoid a clear next step.");
    }
    if (signal.type === "delayed_commitment") {
      risk += 8;
      reasons.push("Commitment language remains tentative.");
    }
    if (signal.type === "future_planning") {
      risk -= 18;
      reasons.push("They reference a future interaction.");
    }
    if (signal.type === "emotional_warmth") {
      risk -= 10;
      reasons.push("There is visible warmth in their wording.");
    }
  });

  if (hasDry && (hasAvoidance || hasDelayed || hasOverinvestment || (!hasQuestions && !hasFuture))) {
    risk += 12;
    reasons.push("Brief replies matter because they appear alongside other disengagement signals.");
  }
  if (repeatedDisengagement >= 3) {
    risk += 10;
    reasons.push("Several disengagement markers appear together.");
  }
  if (hasQuestions) risk -= 8;
  if (hasTrust) risk -= 12;
  if (hasFriendship) risk -= 10;
  if (hasWarmth) risk -= 7;
  if (hasDry && !hasAvoidance && !hasDelayed && !hasOverinvestment) {
    risk = Math.min(risk, 38);
  }
  risk += redFlags.length * 10;
  risk = Math.max(5, Math.min(95, Math.round(risk)));

  return {
    score: risk,
    level: risk >= 67 ? "high" : risk >= 40 ? "medium" : "low",
    reasoning: reasons.length
      ? reasons.slice(0, 3).join(" ")
      : "The chat does not show enough evidence to push ghosting risk strongly in either direction.",
    reasons: reasons.slice(0, 3)
  };
}

function applyRetrievedGuidance(result, retrieved_guidance) {
  const guidance = Array.isArray(retrieved_guidance) ? retrieved_guidance : [];
  if (!guidance.length) return result;

  const topics = guidance.map((item) => String(item.topic || "").toLowerCase());
  const next = {
    ...result,
    green_flags: [...(result.green_flags || [])],
    weak_areas: [...(result.weak_areas || [])]
  };

  if (topics.includes("ghosting") && next.ghosting_risk && !/consistency/i.test(next.ghosting_risk.reasoning || "")) {
    next.ghosting_risk = {
      ...next.ghosting_risk,
      reasoning: `${next.ghosting_risk.reasoning} Consistency over time matters more than one strong or one delayed reply.`.trim()
    };
  }

  if (topics.includes("response-effort") && next.response_effort && next.response_effort.depth === "low") {
    if (!next.weak_areas.some((item) => /effort|depth|substance/i.test(item))) {
      next.weak_areas.push("Reply depth stays limited, so the emotional read should remain cautious.");
    }
  }

  if (topics.includes("future-intent") && next.future_intent && next.future_intent.hasFutureSignals) {
    if (!next.green_flags.some((item) => /future|plan/i.test(item))) {
      next.green_flags.push("Future references matter because they create a more concrete path forward.");
    }
  }

  if (topics.includes("attachment-styles") && next.attachment_clue && next.attachment_clue.style !== "unknown") {
    next.attachment_clue = {
      ...next.attachment_clue,
      reason: `${next.attachment_clue.reason} This is only a pattern clue, not a diagnosis.`
    };
  }

  if (topics.includes("red-flags") && next.red_flags.length && !next.summary.includes("safety")) {
    next.summary = `${next.summary} Safety and respect should carry more weight than attraction when red flags appear.`;
  }

  return next;
}

function buildMockAnalysis({ turns, one_sided, refine_hint, history, timing_context, user_context }) {
  const signals = [];
  const redFlags = [];
  const greenFlags = [];
  const weakAreas = [];
  const context = normalizeUserContext(user_context);
  const goal = String(context.goal || "").toLowerCase();
  const stage = String(context.relationship_stage || "").toLowerCase();
  const moveOnSafely = goal === "move on safely";
  const exStage = stage === "ex";
  const newChatStage = stage === "new chat";
  const aTurns = speakerTurns(turns, "A");
  const bTurns = speakerTurns(turns, "B");
  const avgA = averageLength(aTurns);
  const avgB = averageLength(bTurns);
  const bQuestionCount = countQuestions(bTurns);
  const aQuestionCount = countQuestions(aTurns);
  const bShortCount = bTurns.filter((turn) => textOf(turn).length < 18 || SHORT_REPLY_RE.test(textOf(turn).trim())).length;
  const bDryRatio = bTurns.length ? bShortCount / bTurns.length : 1;
  const lastB = [...bTurns].reverse()[0];
  const timing = timingInsights(timing_context);
  const initiativeBalance = calculateInitiativeBalance(aTurns, bTurns);
  const responseEffort = buildResponseEffort(bTurns.length ? bTurns : aTurns);
  const futureIntent = buildFutureIntent(bTurns.length ? bTurns : turns);

  function addSignal(type, turn, weight, interpretation) {
    if (!turn) return;
    if (isNoisyEvidence(textOf(turn))) return;
    signals.push({
      type,
      evidence: textOf(turn),
      weight: Number(clamp(weight).toFixed(2)),
      interpretation
    });
  }

  addSignal(
    "question_asking",
    firstTurn(bTurns, (text, turn) => text.includes("?") || /\b(kaise|kasa|enna|why|what|how|काय|का)\b/i.test(textOf(turn))),
    bQuestionCount >= 2 ? 0.78 : 0.66,
    "They are inviting the conversation to continue instead of only responding."
  );

  addSignal(
    "curiosity",
    firstTurn(bTurns, (text) => text.includes("?") || /\b(tell|kaise|why|how|really|seriously)\b/.test(text)),
    0.68,
    "Curiosity usually means they want more information or emotional feedback from you."
  );

  addSignal(
    "future_planning",
    firstTurn(bTurns, (text, turn) => FUTURE_RE.test(textOf(turn))),
    0.82,
    "They reference a future moment, which gives the interaction somewhere to go."
  );

  addSignal(
    "teasing",
    firstTurn(bTurns, (text, turn) => TEASE_RE.test(textOf(turn))),
    0.74,
    "Warm teasing creates comfort and positive tension."
  );

  addSignal(
    "emotional_warmth",
    firstTurn(bTurns, (text, turn) => WARM_RE.test(textOf(turn))),
    0.7,
    "Their wording carries warmth instead of purely functional replies."
  );

  addSignal(
    "flirting",
    firstTurn(bTurns, (text, turn) => FLIRT_RE.test(textOf(turn))),
    0.86,
    "Their wording contains explicit playful or flirt-coded energy."
  );

  addSignal(
    "emotional_trust",
    firstTurn(bTurns, (text, turn) => EMOTIONAL_TRUST_RE.test(textOf(turn))),
    0.84,
    "They share emotional trust or personal vulnerability with you."
  );

  addSignal(
    "friendship_comfort",
    firstTurn(bTurns, (text, turn) => FRIENDSHIP_RE.test(textOf(turn))),
    0.76,
    "There is comfort, shared routine, or friendship-style closeness."
  );

  if (bTurns.length >= 2) {
    addSignal(
      "reply_effort",
      lastB,
      avgB >= 36 ? 0.76 : avgB >= 20 ? 0.58 : 0.3,
      avgB >= 20
        ? "Their replies contain enough detail to keep the exchange alive."
        : "Their replies are brief, so the emotional signal is limited."
    );
  }

  if (timing.hasTiming) {
    signals.push({
      type: "timing_pattern",
      evidence: timing.note.slice(0, 220),
      weight: Number(clamp(timing.quick ? 0.62 : timing.longGap ? 0.34 : 0.48).toFixed(2)),
      interpretation: timing.quick
        ? "Visible quick replies can support engagement, but message quality still matters more."
        : timing.longGap
          ? "Visible long gaps reduce certainty unless the person explains them or stays consistent."
          : "Timing is visible, but it should only lightly support the read."
    });
  }

  const bInitiated = bTurns.some((turn, index) => index > 0 && !textOf(turn).includes("?") && textOf(turn).length > 28);
  if (bInitiated) {
    addSignal(
      "topic_initiation",
      bTurns.find((turn) => textOf(turn).length > 28 && !textOf(turn).includes("?")),
      0.67,
      "They add material instead of making you carry the entire conversation."
    );
  }

  const mirrors = bTurns.find((turn) => /\b(same|me too|also|exactly|haan|yes|same here|मलाही)\b/i.test(textOf(turn)));
  addSignal(
    "emotional_mirroring",
    mirrors,
    0.64,
    "They mirror the emotional tone, which can signal comfort."
  );

  addSignal(
    "delayed_commitment",
    firstTurn(bTurns, (text, turn) => AVOID_RE.test(textOf(turn))),
    0.42,
    "They keep the option open but avoid a firm commitment."
  );

  const avoidanceTurn = firstTurn(bTurns, (text, turn) => /\b(busy|not now|can't|cannot|later|another time|idk|depends)\b/i.test(textOf(turn)));
  addSignal(
    "avoidance",
    avoidanceTurn,
    0.28,
    "They create distance or avoid a clear next step, so the read should stay cautious."
  );

  if (bDryRatio >= 0.6 && bTurns.length) {
    addSignal(
      "dry_replies",
      lastB,
      0.22,
      "Short replies reduce certainty because they show limited investment."
    );
  }

  if (one_sided || !bTurns.length) {
    signals.push({
      type: "one_sided",
      evidence: aTurns[0] ? textOf(aTurns[0]) : "Only one speaker is visible.",
      weight: 0.18,
      interpretation: "There is not enough response from the other person to infer attraction safely."
    });
  }

  const disrespectTurn = firstTurn(turns, (text, turn) => DISRESPECT_RE.test(textOf(turn)));
  if (disrespectTurn) {
    const flag = `Potential disrespect or pressure: "${textOf(disrespectTurn)}"`;
    redFlags.push(flag);
    addSignal("respect_level", disrespectTurn, 0.12, "Disrespect or pressure should be treated as a safety concern, not attraction.");
  }

  const validationTurn = firstTurn(turns, (text, turn) => VALIDATION_RE.test(textOf(turn)));
  if (validationTurn) {
    addSignal("validation_seeking", validationTurn, 0.45, "Validation seeking can indicate interest, insecurity, or uncertainty depending on context.");
  }

  const hasFuture = signals.some((signal) => signal.type === "future_planning");
  const hasTeasing = signals.some((signal) => signal.type === "teasing");
  const hasWarmth = signals.some((signal) => signal.type === "emotional_warmth");
  const hasFlirting = signals.some((signal) => signal.type === "flirting");
  const hasTrust = signals.some((signal) => signal.type === "emotional_trust");
  const hasFriendship = signals.some((signal) => signal.type === "friendship_comfort");
  const hasDry = signals.some((signal) => signal.type === "dry_replies");
  const hasAvoidance = signals.some((signal) => signal.type === "delayed_commitment" || signal.type === "avoidance");

  if (hasAvoidance && (hasTeasing || hasFuture || hasWarmth || hasFlirting || hasTrust)) {
    signals.push({
      type: "mixed_signals",
      evidence: lastB ? textOf(lastB) : "The chat contains both warmth and hesitation.",
      weight: 0.48,
      interpretation: "Positive energy is present, but commitment remains unclear."
    });
  }

  const effortGap = avgA - avgB;
  if (aTurns.length > bTurns.length + 1 || effortGap > 35) {
    signals.push({
      type: "overinvestment",
      evidence: aTurns[aTurns.length - 1] ? textOf(aTurns[aTurns.length - 1]) : "Speaker A sends more effort than speaker B.",
      weight: 0.3,
      interpretation: "Speaker A appears to be investing more emotional energy than speaker B."
    });
  }

  const positiveSignalCount = signals.filter((signal) => signal.weight >= 0.6).length;
  const negativeSignalCount = signals.filter((signal) => ["dry_replies", "delayed_commitment", "avoidance", "mixed_signals", "overinvestment", "one_sided", "respect_level"].includes(signal.type)).length;

  if (hasFuture) greenFlags.push("They reference a possible future interaction.");
  if (bQuestionCount > 0) greenFlags.push("They ask questions instead of only answering.");
  if (hasTeasing) greenFlags.push("Their teasing adds comfort and playful tension.");
  if (hasFlirting) greenFlags.push("Their language has clear playful or flirt-coded energy.");
  if (hasTrust) greenFlags.push("They share emotional trust or personal vulnerability.");
  if (hasFriendship) greenFlags.push("There is comfort, routine, or friendship-style closeness.");
  if (avgB >= avgA * 0.8 && bTurns.length) greenFlags.push("Their effort is close to yours.");
  if (timing.quick) greenFlags.push("Visible timing suggests some quick replies, which can support engagement.");

  if (hasAvoidance) weakAreas.push("Commitment is still tentative.");
  if (hasDry) weakAreas.push("Some replies are short or low-effort.");
  if (aTurns.length > bTurns.length + 1 || avgA > avgB * 1.8) weakAreas.push("You may be carrying more of the emotional effort.");
  if (!hasFuture) weakAreas.push("There is no clear plan or future anchor yet.");
  if (positiveSignalCount && negativeSignalCount) weakAreas.push("The chat contains mixed signals.");
  if (timing.longGap) weakAreas.push("Visible long reply gaps reduce certainty; consistency matters more than one fast reply.");
  if (timing.lateNight) weakAreas.push("Late-night replies can show comfort, but they are not proof of attraction.");
  if (moveOnSafely) weakAreas.push("Your stated goal is moving on safely, so emotional safety matters more than testing attraction.");
  if (exStage) weakAreas.push("Ex context makes pushy escalation higher-risk; distance and respect should lead.");
  if (newChatStage) weakAreas.push("New chat context means the score should stay cautious until more pattern data appears.");

  if (hasDry && (hasAvoidance || aTurns.length > bTurns.length + 2 || !bQuestionCount)) redFlags.push("Dry replies are paired with low reciprocity, so pushing harder may backfire.");
  if (aTurns.length > bTurns.length + 2) redFlags.push("The conversation appears one-sided.");

  const userInvestmentRaw = aTurns.length * 12 + avgA + aQuestionCount * 8;
  const otherInvestmentRaw = bTurns.length * 12
    + avgB
    + bQuestionCount * 10
    + (hasFuture ? 12 : 0)
    + (hasTeasing ? 8 : 0)
    + (hasFlirting ? 14 : 0)
    + (hasTrust ? 16 : 0)
    + (hasFriendship ? 10 : 0);
  const investmentTotal = Math.max(1, userInvestmentRaw + otherInvestmentRaw);
  const userInvestment = Math.round((userInvestmentRaw / investmentTotal) * 100);
  const otherInvestment = Math.round((otherInvestmentRaw / investmentTotal) * 100);
  const balance = one_sided || Math.abs(userInvestment - otherInvestment) <= 14
    ? (one_sided ? "user_overinvested" : "balanced")
    : userInvestment > otherInvestment ? "user_overinvested" : "other_person_invested";

  const momentumLevel = one_sided
    ? "unclear"
    : positiveSignalCount >= 3 && !hasDry ? "rising"
      : (hasDry && hasAvoidance) || (hasAvoidance && !hasFuture && !hasTrust && !hasFriendship) ? "dropping"
        : "stable";
  const momentumReason = momentumLevel === "rising"
    ? "The other person adds warmth, curiosity, or future direction."
    : momentumLevel === "dropping"
      ? "Short or tentative replies are reducing conversational energy."
      : momentumLevel === "stable"
        ? "The exchange is continuing, but without decisive escalation."
        : "There is not enough two-sided data to judge momentum.";

  const attachmentStyle = (hasTeasing || hasFlirting) && hasAvoidance
    ? "playful_guarded"
    : (hasDry && hasAvoidance) || hasAvoidance ? "avoidant"
      : balance === "user_overinvested" ? "anxious"
        : positiveSignalCount >= 3 ? "secure"
          : "unknown";
  const attachmentReason = attachmentStyle === "playful_guarded"
    ? "They engage through teasing while keeping commitment slightly open."
    : attachmentStyle === "avoidant"
      ? "They respond, but create distance or keep plans vague."
      : attachmentStyle === "anxious"
        ? "Your side appears to be investing more than their visible response."
        : attachmentStyle === "secure"
          ? "The exchange shows warmth, reciprocity, and relatively clear engagement."
          : "The chat does not provide enough emotional pattern data.";

  signals.push({
    type: "conversational_power_balance",
    evidence: bTurns.length ? `Speaker A turns: ${aTurns.length}, speaker B turns: ${bTurns.length}` : "Speaker B has little or no visible response.",
    weight: Number(clamp(balance === "balanced" ? 0.62 : balance === "other_person_invested" ? 0.72 : 0.32).toFixed(2)),
    interpretation: balance === "user_overinvested"
      ? "Speaker A is doing more of the emotional work."
      : balance === "other_person_invested"
        ? "Speaker B is showing meaningful investment."
        : "The effort balance is reasonably even."
  });

  signals.push({
    type: "ghosting_risk",
    evidence: hasDry || hasAvoidance ? (lastB ? textOf(lastB) : "Brief or avoidant replies.") : "The chat has enough response to keep risk moderate.",
    weight: Number(clamp(hasDry && hasAvoidance ? 0.25 : hasAvoidance ? 0.42 : hasDry ? 0.48 : 0.66).toFixed(2)),
    interpretation: hasDry && hasAvoidance
      ? "Dry and tentative replies together increase the chance that momentum fades."
      : hasDry || hasAvoidance
        ? "This is only a light risk marker unless it repeats with other disengagement signals."
      : "Visible engagement lowers immediate ghosting risk."
  });

  signals.push({
    type: "attraction_momentum",
    evidence: lastB ? textOf(lastB) : "Not enough final response to judge momentum.",
    weight: Number(clamp(momentumLevel === "rising" ? 0.76 : momentumLevel === "stable" ? 0.56 : 0.3).toFixed(2)),
    interpretation: momentumReason
  });

  signals.push({
    type: "comfort_level",
    evidence: hasTeasing || hasWarmth || hasTrust || hasFriendship ? textOf(firstTurn(bTurns, (text, turn) => TEASE_RE.test(textOf(turn)) || WARM_RE.test(textOf(turn)) || EMOTIONAL_TRUST_RE.test(textOf(turn)) || FRIENDSHIP_RE.test(textOf(turn))) || lastB) : (lastB ? textOf(lastB) : "Not enough comfort signal."),
    weight: Number(clamp(hasTrust ? 0.78 : hasFriendship ? 0.72 : hasTeasing ? 0.74 : hasWarmth ? 0.64 : 0.34).toFixed(2)),
    interpretation: hasTeasing || hasWarmth || hasTrust || hasFriendship
      ? "Their tone shows some comfort and emotional ease."
      : "Comfort is not strongly visible yet."
  });

  signals.push({
    type: "clarity_of_intent",
    evidence: hasFuture ? textOf(firstTurn(bTurns, (text, turn) => FUTURE_RE.test(textOf(turn)))) : (lastB ? textOf(lastB) : "No clear intent evidence."),
    weight: Number(clamp(hasFuture && !hasAvoidance ? 0.72 : hasFuture ? 0.56 : 0.3).toFixed(2)),
    interpretation: hasFuture
      ? "There is at least some future-facing intent, though it may still be tentative."
      : "The chat does not clearly show what they want next."
  });

  let confidence = 0.38 + positiveSignalCount * 0.09 - negativeSignalCount * 0.06;
  if (bTurns.length >= 3) confidence += 0.08;
  if (hasFuture) confidence += 0.07;
  if (hasFlirting) confidence += 0.06;
  if (hasTrust) confidence += 0.05;
  if (hasFriendship) confidence += 0.03;
  if (timing.quick && !hasDry) confidence += 0.03;
  if (timing.longGap) confidence -= 0.07;
  if (hasDry && hasAvoidance) confidence -= 0.1;
  else if (hasDry) confidence -= 0.04;
  if (one_sided) confidence = Math.min(confidence, 0.55);
  if (positiveSignalCount <= 1) confidence = Math.min(confidence, 0.5);
  if (hasAvoidance && !hasFuture) confidence = Math.min(confidence, 0.58);
  if (moveOnSafely) confidence = Math.min(confidence, 0.62);
  if (exStage) confidence = Math.min(confidence, 0.66);
  if (newChatStage) confidence = Math.min(confidence, 0.68);
  confidence = Number(clamp(confidence, 0.18, 0.88).toFixed(2));

  const intent = one_sided
    ? "unclear"
    : moveOnSafely ? "emotional_safety_first"
      : redFlags.some((flag) => /disrespect|pressure/i.test(flag)) ? "safety_concern"
      : positiveSignalCount >= 4 && hasFuture ? "open_to_meeting"
        : positiveSignalCount >= 3 ? "warm_interest"
          : hasDry || hasAvoidance ? "curious_but_uncertain"
            : "unclear";

  const summary = one_sided
    ? "The chat is too one-sided to read attraction with confidence."
    : moveOnSafely
      ? "Because your goal is to move on safely, the healthiest read is to protect distance and avoid chasing unclear signals."
      : exStage
        ? "Because this is an ex context, the safest interpretation avoids pushy escalation and looks for consistent respect."
        : intent === "open_to_meeting"
      ? "The other person shows warmth, playful tension, and some future openness."
      : intent === "warm_interest"
        ? "There are positive signals, but the next move should still stay low-pressure."
        : intent === "safety_concern"
          ? "The chat includes a potential respect or pressure issue that should not be ignored."
          : "The evidence is mixed or low-intensity, so attraction should be read cautiously.";

  const ocrConfidenceScore = context.source === "ocr"
    ? context.ocr_quality_score || 54
    : context.source === "manual_review"
      ? context.ocr_quality_score || 84
      : 88;
  const messageCountScore = Math.min(100, Math.round((turns.length / 8) * 100));
  const signalStrengthScore = Math.round(
    ((signals.reduce((total, signal) => total + Number(signal.weight || 0), 0) / Math.max(signals.length, 1)) || 0.35) * 100
  );
  const conversationHealth = buildConversationHealth(signals, redFlags, confidence);
  const ghostingRisk = buildGhostingRisk(signals, redFlags, weakAreas);
  const attachmentClue = detectAttachmentStyle({ signals, red_flags: redFlags });
  const emotionalTrustScore = Math.max(0, Math.min(100, Math.round(
    38 + (hasTrust ? 34 : 0) + (hasWarmth ? 12 : 0) + (hasFriendship ? 10 : 0) + (hasFlirting ? 5 : 0) - (hasAvoidance ? 6 : 0) - redFlags.length * 15
  )));
  const reciprocityScore = Math.max(0, Math.min(100, Math.round(
    44 + (balance === "balanced" ? 20 : balance === "other_person_invested" ? 28 : -16) + bQuestionCount * 6 + (hasFuture ? 8 : 0) - (hasDry && !hasTrust ? 8 : 0)
  )));

  return {
    signals: signals.filter((signal) => !isNoisyEvidence(signal.evidence)),
    intent,
    confidence,
    confidence_score: Math.round(confidence * 100),
    confidence_factors: {
      message_count_score: messageCountScore,
      ocr_quality_score: ocrConfidenceScore,
      signal_strength_score: signalStrengthScore
    },
    summary,
    emotional_investment: {
      user: userInvestment,
      other_person: otherInvestment,
      balance,
      user_percentage: userInvestment,
      other_person_percentage: otherInvestment,
      difference: Math.abs(userInvestment - otherInvestment),
      analysis: balance === "user_overinvested" 
        ? "You are investing more emotionally than they are appearing to reciprocate." 
        : balance === "other_person_invested" 
          ? "They are showing meaningful emotional investment." 
          : "Emotional investment appears reasonably balanced.",
      explanation: balance === "user_overinvested"
        ? "You are investing more emotionally than they are visibly reciprocating."
        : balance === "other_person_invested"
          ? "They are showing meaningful emotional investment from their side."
          : "Emotional investment appears reasonably balanced so far."
    },
    emotional_trust: {
      score: emotionalTrustScore,
      level: emotionalTrustScore >= 70 ? "high" : emotionalTrustScore >= 45 ? "moderate" : "low",
      summary: emotionalTrustScore >= 70
        ? "They show meaningful emotional trust or personal sharing."
        : emotionalTrustScore >= 45
          ? "There is some comfort, but trust is not deeply established yet."
          : "Emotional trust evidence is limited."
    },
    reciprocity: {
      score: reciprocityScore,
      level: reciprocityScore >= 70 ? "high" : reciprocityScore >= 45 ? "moderate" : "low",
      summary: reciprocityScore >= 70
        ? "They are helping carry the exchange."
        : reciprocityScore >= 45
          ? "Reciprocity is present but uneven."
          : "You appear to be doing most of the work."
    },
    conversation_momentum: {
      level: momentumLevel,
      reason: momentumReason
    },
    attachment_clue: {
      style: attachmentClue.style,
      reason: attachmentClue.reason,
      confidence: attachmentClue.confidence
    },
    initiative_balance: initiativeBalance,
    response_effort: responseEffort,
    future_intent: futureIntent,
    conversation_health: {
      score: conversationHealth.score,
      level: conversationHealth.level,
      summary: conversationHealth.summary
    },
    ghosting_risk: ghostingRisk,
    red_flags: redFlags,
    green_flags: greenFlags,
    weak_areas: weakAreas,
    context_used: context,
    history_count: Array.isArray(history) ? history.length : 0,
    refine_hint_used: refine_hint || null
  };
}

async function attractionAnalyser({ turns, one_sided, timing_context, user_context, userId, refine_hint, retrieved_guidance }, { contextStore } = {}) {
  const history = contextStore ? await contextStore.getHistory(userId) : [];
  const guidance = Array.isArray(retrieved_guidance) ? retrieved_guidance : [];
  const system = [
    "You are Agent 3, the Deep Relationship Analyser for an AI Relationship Intelligence product.",
    "Analyze speaker B's emotional signal toward speaker A from the parsed turns. Preserve original quote language and never translate evidence.",
    "Detect attraction, effort balance, momentum, risk, red flags, green flags, and uncertainty. Never overstate attraction.",
    "You may receive curated internal relationship-psychology guidance. Use it only as supporting context. Ground every conclusion in the actual chat evidence.",
    "If timing context is present, use it lightly: fast replies can support engagement, long delays reduce certainty, late-night replies can signal comfort but not necessarily attraction, and consistency matters more than one fast reply.",
    "Use optional user context to adapt the analysis. Do not stereotype gender; gender may only affect wording, never scoring.",
    "If the goal is move on safely, prioritize emotional safety over attraction. If the stage is ex, avoid pushy escalation. If the stage is new chat, avoid overconfident scoring.",
    "If evidence is weak, confidence must be low. If one_sided is true, cap confidence at 0.55.",
    "Flag disrespect, manipulation, coercion, pressure, abuse, or unsafe dynamics clearly.",
    "Return strict JSON matching the required schema. Do not include markdown or extra commentary."
  ].join("\n");

  return callClaudeJson({
    model: models.sonnet,
    system,
    user: JSON.stringify({
      turns,
      one_sided,
      timing_context,
      user_context,
      refine_hint,
      history,
      retrieved_guidance: guidance,
      required_schema: {
        signals: [{ type: "string", evidence: "string quote", weight: 0.0, interpretation: "string" }],
        intent: "string",
        confidence: 0.0,
        confidence_score: 0,
        confidence_factors: {
          message_count_score: 0,
          ocr_quality_score: 0,
          signal_strength_score: 0
        },
        summary: "string",
        emotional_investment: { user: 0, other_person: 0, balance: "balanced", user_percentage: 0, other_person_percentage: 0, explanation: "string" },
        emotional_trust: { score: 0, level: "moderate", summary: "string" },
        reciprocity: { score: 0, level: "moderate", summary: "string" },
        conversation_momentum: { level: "stable", reason: "string" },
        attachment_clue: { style: "unknown", reason: "string" },
        initiative_balance: { started_by: "balanced", maintained_by: "balanced", explanation: "string" },
        response_effort: { average_length_chars: 0, average_length_words: 0, depth: "medium", engagement_score: 0, explanation: "string" },
        future_intent: { hasFutureSignals: false, plans: 0, meetups: 0, callbacks: 0, future_references: [], explanation: "string" },
        conversation_health: { score: 0, level: "cautious", summary: "string" },
        ghosting_risk: { score: 0, level: "medium", reasoning: "string", reasons: [] },
        red_flags: [],
        green_flags: [],
        weak_areas: [],
        context_used: {},
        history_count: 0,
        refine_hint_used: null
      }
    }),
    mock: () => applyRetrievedGuidance(
      buildMockAnalysis({ turns, one_sided, refine_hint, history, timing_context, user_context }),
      guidance
    )
  });
}

module.exports = attractionAnalyser;
