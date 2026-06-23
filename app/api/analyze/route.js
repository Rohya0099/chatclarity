const { runAnalysis } = require("../../../orchestrator");
const { emitEvent, registerAutomationController } = require("../../../automation/event-bus");
const { handleEvent } = require("../../../automation/automation-controller");
const { trackSafeEvent, scoreBucket, confidenceBucket, normalizeSourceType } = require("../../../lib/analytics/safe-events");

const analyzeRateLimitStore = new Map();
const analyzeRateLimitPerMinute = Number(process.env.ANALYZE_RATE_LIMIT_PER_MINUTE || 20);
const analysisTimeoutMs = Number(process.env.ANALYSIS_TIMEOUT_MS || 15000);
const requestBodyLimitBytes = parseBodyLimit(process.env.REQUEST_BODY_LIMIT || "128kb");
const runtime = "nodejs";

let automationRegistered = false;

function ensureAutomationRegistered() {
  if (automationRegistered) return;
  registerAutomationController(handleEvent);
  automationRegistered = true;
}

function parseBodyLimit(value) {
  const match = String(value || "").trim().toLowerCase().match(/^(\d+)\s*(b|kb|mb)?$/);
  if (!match) return 128 * 1024;
  const amount = Number(match[1]);
  const unit = match[2] || "b";
  if (unit === "mb") return amount * 1024 * 1024;
  if (unit === "kb") return amount * 1024;
  return amount;
}

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "geolocation=(), microphone=(), camera=()"
    }
  });
}

function cleanError(status, code, message) {
  return jsonResponse({
    meta: { status: "error" },
    error: { code, message }
  }, status);
}

function getClientIp(req) {
  const forwardedFor = String(req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const realIp = String(req.headers.get("x-real-ip") || "").trim();
  return forwardedFor || realIp || "unknown";
}

function rateLimit(req) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const ip = getClientIp(req);
  const current = analyzeRateLimitStore.get(ip) || { count: 0, resetAt: now + windowMs };

  if (current.resetAt <= now) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }

  current.count += 1;
  analyzeRateLimitStore.set(ip, current);

  for (const [key, data] of analyzeRateLimitStore.entries()) {
    if (data.resetAt <= now) analyzeRateLimitStore.delete(key);
  }

  return current.count <= analyzeRateLimitPerMinute;
}

function withTimeout(promise, timeoutMs) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      const error = new Error("Analysis timed out.");
      error.code = "analysis_timeout";
      reject(error);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
}

function inferLanguageStyle(value) {
  const textValue = String(value || "");
  const lower = textValue.toLowerCase();
  if (/[\u0900-\u097F]/.test(textValue)) return "native_script";
  if (/\b(kya|tum|kaise|hai|kal|achha|acha|yaar|pakka)\b/.test(lower)) return "hinglish";
  if (/\b(tu|udya|ahes|ahe|bhetu|bolu|chal)\b/.test(lower)) return "romanized_indian";
  if (/\b(nee|nalaiku|enna|seri|iruka|paakalam)\b/.test(lower)) return "romanized_indian";
  return "english";
}

function normalizeStructuredMessages(messages) {
  if (!Array.isArray(messages)) return "";
  return messages
    .map((message) => {
      if (!message || typeof message !== "object") return "";
      const textValue = typeof message.text === "string" ? message.text.trim() : "";
      if (!textValue) return "";
      const speaker = String(message.speaker || "unknown").trim().toLowerCase();
      if (speaker === "me" || speaker === "a" || speaker === "user") return `Me: ${textValue}`;
      if (speaker === "other" || speaker === "other person" || speaker === "them" || speaker === "b") return `Them: ${textValue}`;
      return textValue;
    })
    .filter(Boolean)
    .join("\n");
}

function sanitizeString(value, maxLength = 200) {
  if (typeof value !== "string") return "";
  const sanitized = value.replace(/[\x00-\x1F\x7F]/g, "").trim();
  return sanitized.length > maxLength ? sanitized.substring(0, maxLength) : sanitized;
}

function appendUserContextBlock(chatText, userContext) {
  if (!userContext || typeof userContext !== "object") return chatText;
  const context = {
    i_am: sanitizeString(userContext.i_am),
    other_person: sanitizeString(userContext.other_person),
    goal: sanitizeString(userContext.goal),
    relationship_stage: sanitizeString(userContext.relationship_stage),
    source: sanitizeString(userContext.source),
    ocr_quality_score: Number.isFinite(Number(userContext.ocr_quality_score))
      ? Number(userContext.ocr_quality_score)
      : null
  };
  const hasContext = Object.values(context).some((value) => typeof value === "string" && value.trim());
  if (!hasContext && context.ocr_quality_score === null) return chatText;

  return [
    chatText,
    "",
    "[User context:",
    `I am: ${context.i_am || "Prefer not to say"}`,
    `Other person: ${context.other_person || "Prefer not to say"}`,
    `Goal: ${context.goal || "Know interest"}`,
    `Relationship stage: ${context.relationship_stage || "New chat"}`,
    `Source: ${context.source || "text"}`,
    `OCR quality score: ${context.ocr_quality_score === null ? "unknown" : context.ocr_quality_score}`,
    "]"
  ].join("\n");
}

function emitAutomationEvent(type, payload, requestId) {
  ensureAutomationRegistered();
  emitEvent(type, payload, {
    source: "vercel-api",
    requestId
  }).catch((error) => {
    console.error(`[${requestId}] automation event failed`, {
      type,
      message: error.message
    });
  });
}

function safeAnalyzeMetadata({ source, score, confidence, errorCode, sessionId }) {
  return {
    source_type: normalizeSourceType(source),
    score_bucket: scoreBucket(score),
    confidence_bucket: confidenceBucket(confidence),
    error_code: errorCode,
    anonymous_session_id: sessionId,
    timestamp: new Date().toISOString()
  };
}

async function readJsonBody(req) {
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength && contentLength > requestBodyLimitBytes) {
    const error = new Error("Request body is too large.");
    error.code = "body_too_large";
    throw error;
  }

  const rawBody = await req.text();
  if (Buffer.byteLength(rawBody, "utf8") > requestBodyLimitBytes) {
    const error = new Error("Request body is too large.");
    error.code = "body_too_large";
    throw error;
  }
  if (!rawBody.trim()) return {};
  return JSON.parse(rawBody);
}

async function POST(req) {
  if (!rateLimit(req)) {
    return cleanError(429, "rate_limited", "Too many requests. Please wait and try again.");
  }

  const startedAt = Date.now();
  const requestId = `req_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  let body;

  try {
    body = await readJsonBody(req);
  } catch (error) {
    if (error.code === "body_too_large") {
      return cleanError(413, "body_too_large", "Request body is too large.");
    }
    return cleanError(400, "invalid_json", "Request body must be valid JSON.");
  }

  const {
    text: rawText,
    messages,
    mode = "text",
    userId = "anonymous",
    tier = "free",
    source = "text",
    userContext = {}
  } = body || {};
  const baseText = mode === "structured" ? normalizeStructuredMessages(messages) : rawText;
  const text = appendUserContextBlock(baseText, userContext);
  const contextSource = userContext && typeof userContext === "object" ? userContext.source : null;
  const eventSource = contextSource || source;
  const textLength = typeof text === "string" ? text.length : 0;

  console.log(`[${requestId}] /api/analyze request received`, {
    tier: tier || "free",
    textLength,
    source: eventSource,
    status: "received"
  });

  if (mode === "structured" && !Array.isArray(messages)) {
    return cleanError(400, "invalid_messages", "Structured mode requires messages to be an array.");
  }

  if (mode !== "structured" && typeof text !== "string") {
    return cleanError(400, "text_missing", "Request body must include a non-empty text field.");
  }

  if (typeof text !== "string" || text.trim().length === 0) {
    return cleanError(400, "text_missing", "Request body must include a non-empty text field.");
  }

  if (text.trim().length < 3) {
    return cleanError(400, "text_too_short", "Chat text is too short to analyze. Please send a longer conversation.");
  }

  if (text.length > 5000) {
    return cleanError(400, "text_too_long", "Chat text is too long. Please send 5000 characters or fewer.");
  }

  try {
    const result = await withTimeout(runAnalysis({
      text,
      userId,
      plan: tier
    }), analysisTimeoutMs);
    const processingTimeMs = Date.now() - startedAt;

    if (result.halted) {
      const metadata = safeAnalyzeMetadata({
        source: eventSource,
        errorCode: result.reason || "analysis_halted",
        sessionId: userId
      });
      trackSafeEvent("analysis_failed", metadata);
      emitAutomationEvent("ANALYSIS_FAILED", {
        ...metadata,
        statusCode: 400
      }, requestId);
      return cleanError(400, result.reason || "analysis_halted", "The chat could not be analyzed.");
    }

    const metadata = safeAnalyzeMetadata({
      source: eventSource,
      score: result.score,
      confidence: result.confidence_percentage,
      sessionId: userId
    });
    trackSafeEvent("analysis_completed", metadata);
    emitAutomationEvent("ANALYSIS_COMPLETED", metadata, requestId);

    return jsonResponse({
      meta: {
        status: "success",
        processing_time_ms: processingTimeMs
      },
      data: {
        score: result.score,
        label: result.label,
        explanation: result.explanation,
        confidence_percentage: result.confidence_percentage,
        confidence_level: result.confidence_level,
        confidence_factors: result.confidence_factors,
        confidence_notice: result.confidence_notice,
        analysis_confidence: result.analysis_confidence,
        conversation_health_score: result.conversation_health_score,
        conversation_health_level: result.conversation_health_level,
        conversation_health_summary: result.conversation_health_summary,
        psychology_read: result.psychology_read,
        personality_read: result.personality_read,
        intent: result.intent,
        summary: result.summary,
        signals: result.signals,
        replies: result.replies,
        recommended_reply: result.recommended_reply,
        reply_strategy: result.reply_strategy,
        actionable_insights: result.actionable_insights,
        emotional_investment: result.emotional_investment,
        conversation_momentum: result.conversation_momentum,
        attachment_clue: result.attachment_clue,
        initiative_balance: result.initiative_balance,
        response_effort: result.response_effort,
        future_intent: result.future_intent,
        ghosting_risk: result.ghosting_risk,
        red_flags: result.red_flags,
        green_flags: result.green_flags,
        weak_areas: result.weak_areas,
        score_breakdown: result.score_breakdown,
        share_card: result.share_card,
        has_low_confidence: result.has_low_confidence
      }
    });
  } catch (error) {
    console.error(`[${requestId}] /api/analyze failed`, {
      tier: tier || "free",
      textLength,
      source: eventSource,
      status: error.code === "analysis_timeout" ? "timeout" : "failed",
      code: error.code || "analysis_failed"
    });
    const isTimeout = error.code === "analysis_timeout";
    const metadata = safeAnalyzeMetadata({
      source: eventSource,
      errorCode: isTimeout ? "analysis_timeout" : "analysis_failed",
      sessionId: userId
    });
    trackSafeEvent("analysis_failed", metadata);
    emitAutomationEvent("ANALYSIS_FAILED", {
      ...metadata,
      statusCode: isTimeout ? 504 : 500
    }, requestId);
    if (isTimeout) {
      return cleanError(504, "analysis_timeout", "Analysis took too long. Please try again with a shorter chat.");
    }
    return cleanError(500, "analysis_failed", "Unable to analyze chat right now.");
  }
}

function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Allow": "POST, OPTIONS",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

module.exports = {
  POST,
  OPTIONS,
  runtime
};
