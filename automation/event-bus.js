"use strict";

const crypto = require("crypto");

const DEFAULT_RECENT_EVENT_LIMIT = 1000;
const DEFAULT_LISTENER_TIMEOUT_MS = 10_000;

const SENSITIVE_KEY_PATTERNS = [
  /chat/i,
  /conversation/i,
  /message/i,
  /text/i,
  /screenshot/i,
  /image/i,
  /ocr/i,
  /raw/i,
  /token/i,
  /secret/i,
  /password/i,
  /authorization/i,
  /cookie/i,
  /email/i,
  /phone/i,
  /address/i
];

const SAFE_PAYLOAD_KEYS = new Set([
  "userId",
  "anonymous_session_id",
  "tier",
  "plan",
  "amount",
  "currency",
  "cost",
  "count",
  "limit",
  "score_bucket",
  "confidence_bucket",
  "extraction_confidence_bucket",
  "error_code",
  "riskLevel",
  "reason",
  "status",
  "statusCode",
  "requestId",
  "jobId",
  "eventId",
  "source",
  "source_type",
  "action",
  "category",
  "warningsCount",
  "paymentId",
  "subscriptionId",
  "refundId",
  "timestamp"
]);

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_PATTERN = /(?:\+?\d[\s().-]?){8,}/;

const listeners = new Map();
const recentEventIds = new Set();
const recentEventQueue = [];
let analyticsLogger = null;
let automationController = null;
let riskEngineListener = null;

function nowIso() {
  return new Date().toISOString();
}

function createEventId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return crypto.randomBytes(16).toString("hex");
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSensitiveKey(key) {
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(String(key)));
}

function redactValue(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.length <= 24) return "[REDACTED]";
    return `[REDACTED:${value.length}_chars]`;
  }
  if (Array.isArray(value)) return `[REDACTED_ARRAY:${value.length}]`;
  if (typeof value === "object") return "[REDACTED_OBJECT]";
  return "[REDACTED]";
}

function sanitizeAllowedValue(key, value) {
  if (value === null || value === undefined) return value;
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (EMAIL_PATTERN.test(value) || PHONE_PATTERN.test(value)) return "[REDACTED]";
    return value.length > 120 ? `[TRUNCATED:${value.length}_chars]` : value;
  }
  if (isPlainObject(value)) return sanitizePayload(value);
  if (Array.isArray(value)) {
    return value.slice(0, 10).map((item) => (
      isPlainObject(item) ? sanitizePayload(item) : sanitizeAllowedValue(key, item)
    ));
  }
  return undefined;
}

function sanitizePayload(payload, depth = 0) {
  if (depth > 4) return "[MAX_DEPTH]";
  if (!isPlainObject(payload)) return {};

  return Object.entries(payload).reduce((safePayload, [key, value]) => {
    if (SAFE_PAYLOAD_KEYS.has(key)) {
      const safeValue = sanitizeAllowedValue(key, value);
      if (safeValue !== undefined) safePayload[key] = safeValue;
      return safePayload;
    }

    if (isSensitiveKey(key)) {
      return safePayload;
    }
    return safePayload;
  }, {});
}

function safeLog(level, message, metadata = {}) {
  const entry = {
    level,
    message,
    timestamp: nowIso(),
    ...sanitizePayload(metadata)
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
    return;
  }
  if (level === "warn") {
    console.warn(line);
    return;
  }
  console.log(line);
}

function normalizeEventType(type) {
  const normalized = String(type || "").trim().toUpperCase();
  if (!normalized || !/^[A-Z0-9_:.~-]{3,80}$/.test(normalized)) {
    throw new Error("Invalid automation event type.");
  }
  return normalized;
}

function markEventSeen(eventId) {
  if (recentEventIds.has(eventId)) return false;

  recentEventIds.add(eventId);
  recentEventQueue.push(eventId);

  while (recentEventQueue.length > DEFAULT_RECENT_EVENT_LIMIT) {
    const removed = recentEventQueue.shift();
    recentEventIds.delete(removed);
  }

  return true;
}

function withTimeout(promise, timeoutMs, listenerName) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`Automation listener timed out: ${listenerName}`));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
}

function getListenersForType(type) {
  return [
    ...(listeners.get("*") || []),
    ...(listeners.get(type) || [])
  ];
}

function onEvent(type, listener, options = {}) {
  const normalizedType = type === "*" ? "*" : normalizeEventType(type);
  if (typeof listener !== "function") {
    throw new Error("Automation event listener must be a function.");
  }

  const listenerRecord = {
    name: options.name || listener.name || "anonymous-listener",
    timeoutMs: Number(options.timeoutMs || DEFAULT_LISTENER_TIMEOUT_MS),
    handler: listener
  };

  const current = listeners.get(normalizedType) || [];
  current.push(listenerRecord);
  listeners.set(normalizedType, current);

  return function unsubscribe() {
    const next = (listeners.get(normalizedType) || []).filter((item) => item !== listenerRecord);
    listeners.set(normalizedType, next);
  };
}

async function emitEvent(type, payload = {}, options = {}) {
  const eventType = normalizeEventType(type);
  const event = {
    id: options.id || createEventId(),
    type: eventType,
    timestamp: nowIso(),
    payload: sanitizePayload(payload),
    metadata: {
      source: options.source || "app",
      correlationId: options.correlationId || options.requestId || null
    }
  };

  if (!markEventSeen(event.id)) {
    safeLog("warn", "Duplicate automation event ignored.", {
      eventId: event.id,
      type: event.type
    });
    return {
      event,
      duplicate: true,
      listenerResults: []
    };
  }

  safeLog("info", "Automation event emitted.", {
    eventId: event.id,
    type: event.type,
    source: event.metadata.source,
    payload: event.payload
  });

  const listenerResults = await Promise.allSettled(
    getListenersForType(event.type).map((listenerRecord) => (
      withTimeout(
        Promise.resolve().then(() => listenerRecord.handler(event)),
        listenerRecord.timeoutMs,
        listenerRecord.name
      ).then((result) => ({
        listener: listenerRecord.name,
        result
      }))
    ))
  );

  listenerResults.forEach((result) => {
    if (result.status === "rejected") {
      safeLog("error", "Automation event listener failed.", {
        eventId: event.id,
        type: event.type,
        reason: result.reason ? result.reason.message : "Unknown listener failure"
      });
    }
  });

  return {
    event,
    duplicate: false,
    listenerResults
  };
}

function registerRiskEngine(listener) {
  if (riskEngineListener) riskEngineListener();
  riskEngineListener = onEvent("*", listener, {
    name: "risk-engine",
    timeoutMs: DEFAULT_LISTENER_TIMEOUT_MS
  });
  return riskEngineListener;
}

function registerAnalyticsLogger(listener) {
  if (analyticsLogger) analyticsLogger();
  analyticsLogger = onEvent("*", listener, {
    name: "analytics-logger",
    timeoutMs: 5_000
  });
  return analyticsLogger;
}

function registerAutomationController(listener) {
  if (automationController) automationController();
  automationController = onEvent("*", listener, {
    name: "automation-controller",
    timeoutMs: DEFAULT_LISTENER_TIMEOUT_MS
  });
  return automationController;
}

function clearEventBusForTests() {
  listeners.clear();
  recentEventIds.clear();
  recentEventQueue.length = 0;
  analyticsLogger = null;
  automationController = null;
  riskEngineListener = null;
}

async function simulateRefundRequest(overrides = {}) {
  return emitEvent("REFUND_REQUEST", {
    userId: overrides.userId || "test_user",
    amount: overrides.amount || 800,
    currency: overrides.currency || "INR",
    paymentId: overrides.paymentId || "pay_test",
    reason: overrides.reason || "Customer requested refund."
  }, {
    source: "test-simulator"
  });
}

async function simulateTrafficSpike(overrides = {}) {
  return emitEvent("SUSPICIOUS_TRAFFIC_SPIKE", {
    userId: overrides.userId || "aggregate",
    count: overrides.count || 5000,
    limit: overrides.limit || 1000,
    reason: overrides.reason || "Traffic exceeded configured threshold."
  }, {
    source: "test-simulator"
  });
}

async function simulateApiCostSpike(overrides = {}) {
  return emitEvent("API_COST_SPIKE", {
    userId: overrides.userId || "aggregate",
    cost: overrides.cost || 2500,
    currency: overrides.currency || "INR",
    limit: overrides.limit || 1000,
    reason: overrides.reason || "API cost exceeded configured threshold."
  }, {
    source: "test-simulator"
  });
}

module.exports = {
  emitEvent,
  onEvent,
  registerRiskEngine,
  registerAnalyticsLogger,
  registerAutomationController,
  sanitizePayload,
  safeLog,
  simulateRefundRequest,
  simulateTrafficSpike,
  simulateApiCostSpike,
  clearEventBusForTests
};
