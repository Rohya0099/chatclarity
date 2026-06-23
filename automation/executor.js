"use strict";

const executedActions = new Set();
const EXECUTED_ACTIONS_MAX_SIZE = 10000;
const EXECUTED_ACTIONS_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Track when actions were added for TTL cleanup
const actionTimestamps = new Map();

function cleanupExecutedActions() {
  const now = Date.now();
  // Remove expired entries
  for (const [key, timestamp] of actionTimestamps.entries()) {
    if (now - timestamp > EXECUTED_ACTIONS_TTL_MS) {
      executedActions.delete(key);
      actionTimestamps.delete(key);
    }
  }
  // If still over limit, remove oldest entries
  if (executedActions.size > EXECUTED_ACTIONS_MAX_SIZE) {
    const entriesToRemove = executedActions.size - EXECUTED_ACTIONS_MAX_SIZE;
    let removed = 0;
    for (const key of executedActions.keys()) {
      if (removed >= entriesToRemove) break;
      executedActions.delete(key);
      actionTimestamps.delete(key);
      removed++;
    }
  }
}

// Run cleanup every hour
setInterval(cleanupExecutedActions, 60 * 60 * 1000);

const ALLOWED_ACTIONS = new Set([
  "no_op",
  "refund",
  "downgrade_subscription",
  "block_abusive_user",
  "temporary_rate_limit",
  "send_notification"
]);

function safePayload(payload) {
  if (!payload || typeof payload !== "object") return {};
  const nestedPayload = payload.payload && typeof payload.payload === "object" ? payload.payload : {};
  return {
    type: payload.type || nestedPayload.type || payload.approvalType,
    userId: payload.userId || nestedPayload.userId,
    amount: payload.amount ?? nestedPayload.amount,
    currency: payload.currency || nestedPayload.currency,
    cost: payload.cost ?? nestedPayload.cost,
    count: payload.count ?? nestedPayload.count,
    limit: payload.limit ?? nestedPayload.limit,
    action: payload.action || nestedPayload.action,
    eventId: payload.eventId || nestedPayload.eventId,
    paymentId: payload.paymentId || nestedPayload.paymentId,
    subscriptionId: payload.subscriptionId || nestedPayload.subscriptionId,
    refundId: payload.refundId || nestedPayload.refundId,
    reason: payload.reason || nestedPayload.reason
  };
}

function inferAction(event) {
  const nestedPayload = event.payload && typeof event.payload === "object" ? event.payload : {};
  const explicitAction = String(event.action || nestedPayload.action || "").trim();
  if (ALLOWED_ACTIONS.has(explicitAction)) return explicitAction;

  const type = String(event.type || nestedPayload.type || event.approvalType || "").trim().toUpperCase();
  if (type === "ANALYSIS_COMPLETED" || type === "ANALYSIS_FAILED" || type === "OCR_CONFIDENCE_LOW") return "no_op";
  if (type === "REFUND_REQUEST") return "refund";
  if (type === "REPEATED_FAILED_PAYMENT") return "downgrade_subscription";
  if (type === "ABUSE_DETECTED") return "block_abusive_user";
  if (type === "TRAFFIC_SPIKE" || type === "SUSPICIOUS_TRAFFIC_SPIKE") return "temporary_rate_limit";
  if (type === "FREE_LIMIT_WARNING_SENT") return "send_notification";

  return explicitAction || "send_notification";
}

function validateAction(payload, approved) {
  if (!approved) {
    throw new Error("Action execution requires approval.");
  }

  const action = inferAction(payload);
  if (!ALLOWED_ACTIONS.has(action)) {
    throw new Error("Unsupported automation action.");
  }

  return action;
}

async function executeAction(payload = {}, approved = false) {
  const safe = safePayload(payload);
  const action = validateAction(safe, approved);
  const idempotencyKey = safe.eventId || safe.refundId || safe.paymentId || `${action}:${safe.userId || "unknown"}`;

  if (executedActions.has(idempotencyKey)) {
    return {
      ok: true,
      duplicate: true,
      action,
      idempotencyKey
    };
  }

  executedActions.add(idempotencyKey);
  actionTimestamps.set(idempotencyKey, Date.now());

  // Trigger cleanup if growing too large
  if (executedActions.size > EXECUTED_ACTIONS_MAX_SIZE * 0.8) {
    cleanupExecutedActions();
  }

  return {
    ok: true,
    duplicate: false,
    action,
    idempotencyKey,
    executedAt: new Date().toISOString()
  };
}

module.exports = {
  executeAction
};
