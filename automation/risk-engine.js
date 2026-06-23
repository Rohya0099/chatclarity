"use strict";

const LOW_RISK_TYPES = new Set([
  "ANALYSIS_COMPLETED",
  "ANALYSIS_FAILED",
  "FREE_LIMIT_WARNING_SENT",
  "SUBSCRIPTION_RENEWED"
]);

const HIGH_RISK_TYPES = new Set([
  "ABUSE_DETECTED",
  "SECURITY_ANOMALY",
  "POSSIBLE_MINOR_CONTENT",
  "SENSITIVE_CONTENT_FLAG"
]);

function readPositiveNumber(name, fallback) {
  const rawValue = process.env[name];
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

function getRiskConfig() {
  return {
    maxApiCost: readPositiveNumber("AUTOMATION_MAX_API_COST", 2000),
    refundLimit: readPositiveNumber("AUTOMATION_REFUND_LIMIT", 500),
    trafficSpikeLimit: readPositiveNumber("AUTOMATION_TRAFFIC_SPIKE_LIMIT", 1000),
    approvalExpiryMinutes: readPositiveNumber("AUTOMATION_APPROVAL_EXPIRY_MINUTES", 60)
  };
}

function normalizeEvent(event) {
  const safeEvent = event && typeof event === "object" ? event : {};
  const payload = safeEvent.payload && typeof safeEvent.payload === "object" ? safeEvent.payload : {};

  return {
    eventId: safeEvent.id || safeEvent.eventId || null,
    type: String(safeEvent.type || "").trim().toUpperCase(),
    payload
  };
}

function numberFromPayload(payload, keys, fallback = 0) {
  for (const key of keys) {
    const value = Number(payload[key]);
    if (Number.isFinite(value)) return value;
  }
  return fallback;
}

function decision({ eventId, type, riskLevel, requiresApproval, reason, recommendedAction }) {
  return {
    eventId,
    type,
    riskLevel,
    requiresApproval,
    reason,
    recommendedAction
  };
}

function createRiskDecision(event) {
  const config = getRiskConfig();
  const { eventId, type, payload } = normalizeEvent(event);

  if (!type) {
    return decision({
      eventId,
      type: "UNKNOWN",
      riskLevel: "HIGH",
      requiresApproval: true,
      reason: "Event type is missing or invalid.",
      recommendedAction: "Hold event for manual review."
    });
  }

  if (LOW_RISK_TYPES.has(type)) {
    return decision({
      eventId,
      type,
      riskLevel: "LOW",
      requiresApproval: false,
      reason: `${type} is an expected low-risk automation event.`,
      recommendedAction: "Execute automatically."
    });
  }

  if (type === "FAILED_PAYMENT_RETRY") {
    const retryCount = numberFromPayload(payload, ["retryCount", "retry_count", "count"], 0);
    if (retryCount <= 3) {
      return decision({
        eventId,
        type,
        riskLevel: "LOW",
        requiresApproval: false,
        reason: `Failed payment retry count is ${retryCount}, within the auto-retry limit.`,
        recommendedAction: "Retry payment automatically."
      });
    }

    return decision({
      eventId,
      type,
      riskLevel: "MEDIUM",
      requiresApproval: true,
      reason: `Failed payment retry count is ${retryCount}, above the auto-retry limit.`,
      recommendedAction: "Request approval before additional payment action."
    });
  }

  if (type === "OCR_CONFIDENCE_LOW") {
    const confidence = numberFromPayload(payload, ["confidence", "ocrConfidence", "ocr_confidence"], 0);
    if (confidence < 40) {
      return decision({
        eventId,
        type,
        riskLevel: "HIGH",
        requiresApproval: true,
        reason: `OCR confidence is ${confidence}, below the safe automation threshold.`,
        recommendedAction: "Require manual review before analysis or automation."
      });
    }

    if (confidence >= 40 && confidence <= 60) {
      return decision({
        eventId,
        type,
        riskLevel: "MEDIUM",
        requiresApproval: false,
        reason: `OCR confidence is ${confidence}, requiring user review but not admin approval.`,
        recommendedAction: "Ask user to review extracted text before analysis."
      });
    }

    return decision({
      eventId,
      type,
      riskLevel: "LOW",
      requiresApproval: false,
      reason: `OCR confidence is ${confidence}, above the low-confidence range.`,
      recommendedAction: "Continue normal user review flow."
    });
  }

  if (type === "REPEATED_FAILED_PAYMENT") {
    const count = numberFromPayload(payload, ["count", "failedCount", "failed_count"], 0);
    if (count >= 3) {
      return decision({
        eventId,
        type,
        riskLevel: "MEDIUM",
        requiresApproval: true,
        reason: `Repeated failed payments detected: ${count}.`,
        recommendedAction: "Request approval before changing billing or subscription state."
      });
    }

    return decision({
      eventId,
      type,
      riskLevel: "LOW",
      requiresApproval: false,
      reason: `Failed payment count is ${count}, below repeated-failure threshold.`,
      recommendedAction: "Continue normal payment retry flow."
    });
  }

  if (type === "MODERATE_TRAFFIC_SPIKE") {
    return decision({
      eventId,
      type,
      riskLevel: "MEDIUM",
      requiresApproval: false,
      reason: "Traffic is elevated but not above the high-risk threshold.",
      recommendedAction: "Increase monitoring and apply soft rate-limit hooks if configured."
    });
  }

  if (type === "REFUND_REQUEST") {
    const amount = numberFromPayload(payload, ["amount", "refundAmount", "refund_amount"], 0);
    if (amount > config.refundLimit) {
      return decision({
        eventId,
        type,
        riskLevel: "HIGH",
        requiresApproval: true,
        reason: `Refund amount ${amount} exceeds configured limit ${config.refundLimit}.`,
        recommendedAction: "Request admin approval before refund execution."
      });
    }

    return decision({
      eventId,
      type,
      riskLevel: "LOW",
      requiresApproval: false,
      reason: `Refund amount ${amount} is within configured limit ${config.refundLimit}.`,
      recommendedAction: "Execute refund automatically if payment validation passes."
    });
  }

  if (type === "API_COST_SPIKE") {
    const cost = numberFromPayload(payload, ["cost", "apiCost", "api_cost"], 0);
    if (cost > config.maxApiCost) {
      return decision({
        eventId,
        type,
        riskLevel: "HIGH",
        requiresApproval: true,
        reason: `API cost ${cost} exceeds configured limit ${config.maxApiCost}.`,
        recommendedAction: "Request approval before continuing high-cost automation."
      });
    }

    return decision({
      eventId,
      type,
      riskLevel: "LOW",
      requiresApproval: false,
      reason: `API cost ${cost} is within configured limit ${config.maxApiCost}.`,
      recommendedAction: "Continue normal operation."
    });
  }

  if (type === "TRAFFIC_SPIKE") {
    const requestsPerHour = numberFromPayload(payload, ["requestsPerHour", "requests_per_hour", "count"], 0);
    if (requestsPerHour > config.trafficSpikeLimit) {
      return decision({
        eventId,
        type,
        riskLevel: "HIGH",
        requiresApproval: true,
        reason: `Traffic spike ${requestsPerHour}/hour exceeds configured limit ${config.trafficSpikeLimit}.`,
        recommendedAction: "Request approval before blocking, throttling, or escalating."
      });
    }

    return decision({
      eventId,
      type,
      riskLevel: "MEDIUM",
      requiresApproval: false,
      reason: `Traffic spike ${requestsPerHour}/hour is below high-risk threshold.`,
      recommendedAction: "Monitor and apply soft abuse protection hooks."
    });
  }

  if (HIGH_RISK_TYPES.has(type)) {
    return decision({
      eventId,
      type,
      riskLevel: "HIGH",
      requiresApproval: true,
      reason: `${type} is classified as a high-risk event.`,
      recommendedAction: "Request admin approval before executing any action."
    });
  }

  return decision({
    eventId,
    type,
    riskLevel: "MEDIUM",
    requiresApproval: true,
    reason: "Unknown automation event type. Defaulting to manual approval.",
    recommendedAction: "Review event before executing any action."
  });
}

function isAutoApproved(event) {
  return createRiskDecision(event).requiresApproval === false;
}

function requiresApproval(event) {
  return createRiskDecision(event).requiresApproval === true;
}

module.exports = {
  getRiskConfig,
  createRiskDecision,
  isAutoApproved,
  requiresApproval
};
