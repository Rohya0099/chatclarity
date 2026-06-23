"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { getRiskConfig } = require("./risk-engine");

const DATA_DIR = path.join(__dirname, "data");
const APPROVALS_FILE = path.join(DATA_DIR, "approvals.json");

const ALLOWED_FINAL_STATUSES = new Set([
  "approved",
  "rejected",
  "expired"
]);

const SAFE_PAYLOAD_KEYS = new Set([
  "userId",
  "tier",
  "plan",
  "amount",
  "currency",
  "cost",
  "count",
  "limit",
  "retryCount",
  "requestsPerHour",
  "confidence",
  "ocrConfidence",
  "riskLevel",
  "reason",
  "status",
  "requestId",
  "jobId",
  "eventId",
  "type",
  "source",
  "action",
  "category",
  "paymentId",
  "subscriptionId",
  "refundId",
  "createdAt",
  "timestamp",
  "recommendedAction"
]);

const SENSITIVE_KEY_PATTERNS = [
  /chat/i,
  /conversation/i,
  /messages?/i,
  /ocr/i,
  /ocrText/i,
  /screenshot/i,
  /image/i,
  /base64/i,
  /raw/i,
  /rawText/i,
  /text/i,
  /content/i,
  /email/i,
  /phone/i,
  /address/i,
  /token/i,
  /secret/i,
  /password/i,
  /authorization/i,
  /cookie/i
];

function createId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return crypto.randomBytes(16).toString("hex");
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSensitiveKey(key) {
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(String(key)));
}

function sanitizePayload(payload, depth = 0) {
  if (!isPlainObject(payload) || depth > 3) return {};

  return Object.entries(payload).reduce((safePayload, [key, value]) => {
    if (isSensitiveKey(key)) return safePayload;

    if (!SAFE_PAYLOAD_KEYS.has(key)) {
      if (isPlainObject(value)) {
        const nested = sanitizePayload(value, depth + 1);
        if (Object.keys(nested).length) safePayload[key] = nested;
      }
      return safePayload;
    }

    if (isPlainObject(value)) {
      safePayload[key] = sanitizePayload(value, depth + 1);
      return safePayload;
    }

    if (Array.isArray(value)) {
      safePayload[key] = value
        .slice(0, 20)
        .filter((item) => item === null || ["string", "number", "boolean"].includes(typeof item));
      return safePayload;
    }

    if (value === null || ["string", "number", "boolean"].includes(typeof value)) {
      safePayload[key] = value;
    }

    return safePayload;
  }, {});
}

function normalizeEvent(event) {
  const safeEvent = isPlainObject(event) ? event : {};
  return {
    id: safeEvent.id || safeEvent.eventId || null,
    type: String(safeEvent.type || "UNKNOWN").trim().toUpperCase(),
    payload: isPlainObject(safeEvent.payload) ? safeEvent.payload : {}
  };
}

function normalizeRiskDecision(riskDecision) {
  const decision = isPlainObject(riskDecision) ? riskDecision : {};
  return {
    riskLevel: ["LOW", "MEDIUM", "HIGH"].includes(decision.riskLevel) ? decision.riskLevel : "HIGH",
    reason: String(decision.reason || "Approval required."),
    recommendedAction: String(decision.recommendedAction || "Review before execution.")
  };
}

function cloneApproval(approval) {
  if (!approval) return null;
  return {
    ...approval,
    payload: { ...approval.payload }
  };
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(APPROVALS_FILE)) {
    fs.writeFileSync(APPROVALS_FILE, "[]", "utf8");
  }
}

function readApprovals() {
  ensureDataFile();

  try {
    const raw = fs.readFileSync(APPROVALS_FILE, "utf8");
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function writeApprovals(approvalList) {
  ensureDataFile();
  const sanitized = Array.isArray(approvalList)
    ? approvalList.map((approval) => ({
      ...approval,
      payload: sanitizePayload(approval.payload)
    }))
    : [];
  const tempFile = `${APPROVALS_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(sanitized, null, 2), "utf8");
  fs.renameSync(tempFile, APPROVALS_FILE);
}

function createApprovalRequest(event, riskDecision) {
  const safeEvent = normalizeEvent(event);
  const decision = normalizeRiskDecision(riskDecision);
  const createdAt = Date.now();
  const config = getRiskConfig();
  const expiresAt = createdAt + config.approvalExpiryMinutes * 60 * 1000;

  const approval = {
    id: createId(),
    eventId: safeEvent.id,
    type: safeEvent.type,
    status: "pending",
    createdAt,
    expiresAt,
    riskLevel: decision.riskLevel,
    reason: decision.reason,
    payload: {
      ...sanitizePayload({
      ...safeEvent.payload,
      recommendedAction: decision.recommendedAction
      }),
      type: safeEvent.type,
      eventId: safeEvent.id
    }
  };

  const approvalList = readApprovals();
  approvalList.push(approval);
  writeApprovals(approvalList);
  return cloneApproval(approval);
}

function findDuplicatePendingApproval(event, riskDecision, windowMs = 10 * 60 * 1000) {
  const safeEvent = normalizeEvent(event);
  const decision = normalizeRiskDecision(riskDecision);
  const now = Date.now();
  const payload = sanitizePayload(safeEvent.payload);
  const userId = payload.userId || null;
  const source = payload.source || safeEvent.payload.source || null;

  const duplicate = readApprovals().find((approval) => {
    if (approval.status !== "pending") return false;
    if (now - Number(approval.createdAt || 0) > windowMs) return false;
    if (approval.type !== safeEvent.type) return false;
    if (approval.reason !== decision.reason) return false;

    const approvalPayload = sanitizePayload(approval.payload);
    const approvalUserId = approvalPayload.userId || null;
    const approvalSource = approvalPayload.source || null;

    return approvalUserId === userId && approvalSource === source;
  });

  return cloneApproval(duplicate || null);
}

function getApprovalById(id) {
  if (!id) return null;
  const approval = readApprovals().find((item) => item.id === String(id));
  return cloneApproval(approval || null);
}

function updateApprovalStatus(id, status) {
  if (!ALLOWED_FINAL_STATUSES.has(status)) {
    throw new Error("Invalid approval status.");
  }

  const approvalList = readApprovals();
  const index = approvalList.findIndex((item) => item.id === String(id || ""));
  if (index < 0) return null;

  const approval = approvalList[index];
  if (approval.status !== "pending") {
    return cloneApproval(approval);
  }

  approval.status = status;
  approval.updatedAt = Date.now();
  approval.payload = sanitizePayload(approval.payload);
  approvalList[index] = approval;
  writeApprovals(approvalList);

  return cloneApproval(approval);
}

function listPendingApprovals() {
  expireOldApprovals();
  return readApprovals()
    .filter((approval) => approval.status === "pending")
    .map(cloneApproval);
}

function expireOldApprovals() {
  const now = Date.now();
  const expired = [];
  const approvalList = readApprovals();
  let changed = false;

  approvalList.forEach((approval) => {
    if (approval.status === "pending" && approval.expiresAt < now) {
      approval.status = "expired";
      approval.updatedAt = now;
      approval.payload = sanitizePayload(approval.payload);
      expired.push(cloneApproval(approval));
      changed = true;
    }
  });

  if (changed) writeApprovals(approvalList);

  return expired;
}

module.exports = {
  createApprovalRequest,
  findDuplicatePendingApproval,
  getApprovalById,
  updateApprovalStatus,
  listPendingApprovals,
  expireOldApprovals
};
