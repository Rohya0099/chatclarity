require("dotenv").config();

process.env.MOCK_AI = process.env.MOCK_AI || "true";
process.env.MOCK_SUPABASE = process.env.MOCK_SUPABASE || "true";
process.env.MOCK_RAZORPAY = process.env.MOCK_RAZORPAY || "true";
process.env.MOCK_LANGFUSE = process.env.MOCK_LANGFUSE || "true";
process.env.MOCK_REDIS = process.env.MOCK_REDIS || "true";

const express = require("express");
const helmet = require("helmet");
const { runAnalysis } = require("./orchestrator");
const { emitEvent, registerAutomationController } = require("./automation/event-bus");
const { handleEvent } = require("./automation/automation-controller");

registerAutomationController(handleEvent);

const app = express();
const port = Number(process.env.PORT || 5000);
const requestBodyLimit = process.env.REQUEST_BODY_LIMIT || "128kb";
const analyzeRateLimitPerMinute = Number(process.env.ANALYZE_RATE_LIMIT_PER_MINUTE || 20);
const analysisTimeoutMs = Number(process.env.ANALYSIS_TIMEOUT_MS || 15000);

const LOCAL_DEV_ORIGINS = new Set([
  "http://localhost:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:3001"
]);

function parseAllowedOrigins(value) {
  return String(value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function isLanDevOrigin(origin) {
  if (typeof origin !== "string") return false;
  return /^http:\/\/10(?:\.\d{1,3}){3}:3001$/i.test(origin)
    || /^http:\/\/192\.168(?:\.\d{1,3}){2}:3001$/i.test(origin)
    || /^http:\/\/172\.(1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2}:3001$/i.test(origin);
}

function isAllowedOrigin(origin) {
  if (!origin) return true;

  const isProduction = process.env.NODE_ENV === "production";
  const productionOrigins = parseAllowedOrigins(process.env.ALLOWED_ORIGINS);

  if (isProduction) {
    return productionOrigins.includes(origin);
  }

  return LOCAL_DEV_ORIGINS.has(origin)
    || isLanDevOrigin(origin)
    || productionOrigins.includes(origin);
}

function getHelmetOriginSources() {
  const productionOrigins = parseAllowedOrigins(process.env.ALLOWED_ORIGINS);
  return [...new Set([
    ...LOCAL_DEV_ORIGINS,
    ...productionOrigins
  ])];
}

// Security headers with helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Required for Next.js dev
      styleSrc: ["'self'", "'unsafe-inline'"], // Required for inline styles
      imgSrc: ["'self'", "data:", "blob:", ...getHelmetOriginSources()],
      connectSrc: ["'self'", ...getHelmetOriginSources()],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: "same-site" },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: "deny" },
  hidePoweredBy: true,
  hsts: { maxAge: 31536000, includeSubDomains: true },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: { permittedPolicies: "none" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  xssFilter: true
}));

// Custom security headers
app.use((req, res, next) => {
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
  next();
});

// Rate limit cleanup interval
const RATE_LIMIT_TTL_MS = 60 * 60 * 1000; // 1 hour
const analyzeRateLimitStore = new Map();

// Clean up old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of analyzeRateLimitStore.entries()) {
    if (data.resetAt < now) {
      analyzeRateLimitStore.delete(ip);
    }
  }
}, RATE_LIMIT_TTL_MS);

app.use(helmet());

// Remove duplicate security headers
// app.use(helmet()); // Already added above with custom configuration

function inferLanguageStyle(value) {
  const textValue = String(value || "");
  const lower = textValue.toLowerCase();
  if (/[\u0900-\u097F]/.test(textValue)) return "native_script";
  if (/\b(kya|tum|kaise|hai|kal|achha|acha|yaar|pakka)\b/.test(lower)) return "hinglish";
  if (/\b(tu|udya|ahes|ahe|bhetu|bolu|chal)\b/.test(lower)) return "romanized_indian";
  if (/\b(nee|nalaiku|enna|seri|iruka|paakalam)\b/.test(lower)) return "romanized_indian";
  return "english";
}

function emitAutomationEvent(type, payload, requestId) {
  emitEvent(type, payload, {
    source: "express-api",
    requestId
  }).catch((error) => {
    console.error(`[${requestId}] automation event failed`, {
      type,
      message: error.message
    });
  });
}

function cleanError(res, status, code, message) {
  return res.status(status).json({
    meta: { status: "error" },
    error: { code, message }
  });
}

function getClientIp(req) {
  const forwardedFor = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwardedFor || req.ip || req.socket.remoteAddress || "unknown";
}

function analyzeRateLimiter(req, res, next) {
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

  if (current.count > analyzeRateLimitPerMinute) {
    return cleanError(res, 429, "rate_limited", "Too many requests. Please wait and try again.");
  }

  return next();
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
  // Remove control characters and trim
  let sanitized = value.replace(/[\x00-\x1F\x7F]/g, "").trim();
  // Limit length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  return sanitized;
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

app.use((req, res, next) => {
  const requestOrigin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const originAllowed = isAllowedOrigin(requestOrigin);

  if (originAllowed && requestOrigin) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    if (!originAllowed && requestOrigin) {
      return res.sendStatus(403);
    }
    return res.sendStatus(204);
  }

  if (!originAllowed && requestOrigin) {
    return cleanError(res, 403, "cors_blocked", "Origin is not allowed.");
  }

  return next();
});

app.use(express.json({ limit: requestBodyLimit }));

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "ai-attract-backend-mvp",
    mock_mode: {
      ai: process.env.MOCK_AI,
      redis: process.env.MOCK_REDIS,
      supabase: process.env.MOCK_SUPABASE,
      razorpay: process.env.MOCK_RAZORPAY,
      langfuse: process.env.MOCK_LANGFUSE
    }
  });
});

app.post("/analyze", analyzeRateLimiter, async (req, res) => {
  const startedAt = Date.now();
  const requestId = `req_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const {
    text: rawText,
    messages,
    mode = "text",
    userId = "anonymous",
    tier = "free",
    source = "text",
    userContext = {}
  } = req.body || {};
  const baseText = mode === "structured" ? normalizeStructuredMessages(messages) : rawText;
  const text = appendUserContextBlock(baseText, userContext);
  const contextSource = userContext && typeof userContext === "object" ? userContext.source : null;
  const eventSource = contextSource || source;
  const textLength = typeof text === "string" ? text.length : 0;

  console.log(`[${requestId}] /analyze request received`, {
    tier: tier || "free",
    textLength,
    source: eventSource,
    status: "received"
  });

  if (mode === "structured" && !Array.isArray(messages)) {
    return cleanError(res, 400, "invalid_messages", "Structured mode requires messages to be an array.");
  }

  if (mode !== "structured" && typeof text !== "string") {
    return cleanError(res, 400, "text_missing", "Request body must include a non-empty text field.");
  }

  if (typeof text !== "string" || text.trim().length === 0) {
    return cleanError(res, 400, "text_missing", "Request body must include a non-empty text field.");
  }

  if (text.trim().length < 3) {
    return cleanError(res, 400, "text_too_short", "Chat text is too short to analyze. Please send a longer conversation.");
  }

  if (text.length > 5000) {
    return cleanError(res, 400, "text_too_long", "Chat text is too long. Please send 5000 characters or fewer.");
  }

  try {
    const result = await withTimeout(runAnalysis({
      text,
      userId,
      plan: tier
    }), analysisTimeoutMs);
    const processingTimeMs = Date.now() - startedAt;

    if (result.halted) {
      emitAutomationEvent("ANALYSIS_FAILED", {
        userId,
        reason: result.reason || "analysis_halted",
        statusCode: 400
      }, requestId);
      return cleanError(res, 400, result.reason || "analysis_halted", "The chat could not be analyzed.");
    }

    console.log(`[${requestId}] /analyze result generated`, {
      tier: tier || "free",
      textLength,
      source: eventSource,
      status: "success",
      processingTimeMs
    });

    emitAutomationEvent("ANALYSIS_COMPLETED", {
      userId,
      tier,
      score: result.score,
      label: result.label,
      language_style: inferLanguageStyle(text),
      processing_time_ms: processingTimeMs,
      source: ["text", "ocr", "manual_review"].includes(eventSource) ? eventSource : "text"
    }, requestId);

    return res.json({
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
    console.error(`[${requestId}] /analyze failed`, {
      tier: tier || "free",
      textLength,
      source: eventSource,
      status: error.code === "analysis_timeout" ? "timeout" : "failed",
      code: error.code || "analysis_failed"
    });
    const isTimeout = error.code === "analysis_timeout";
    emitAutomationEvent("ANALYSIS_FAILED", {
      userId,
      reason: isTimeout ? "analysis_timeout" : "analysis_failed",
      statusCode: isTimeout ? 504 : 500
    }, requestId);
    if (isTimeout) {
      return cleanError(res, 504, "analysis_timeout", "Analysis took too long. Please try again with a shorter chat.");
    }
    return cleanError(res, 500, "analysis_failed", "Unable to analyze chat right now.");
  }
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`AI Attract backend MVP API listening on http://localhost:${port}`);
    console.log("POST /analyze is ready for Postman or curl.");
  });
}

module.exports = app;
