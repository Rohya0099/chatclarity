"use strict";

const ALLOWED_METADATA_KEYS = new Set([
  "analysis_count",
  "source_type",
  "score_bucket",
  "confidence_bucket",
  "clicked_share",
  "clicked_upgrade",
  "extraction_confidence_bucket",
  "error_code",
  "timestamp",
  "anonymous_session_id"
]);

const BLOCKED_KEY_PATTERN = /chat|conversation|messages?|text|screenshot|image|ocr(?:_|$|text)|raw|input|content|email|phone|name|address|token|secret|password|authorization|cookie/i;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_PATTERN = /(?:\+?\d[\s().-]?){8,}/;

function bucketNumber(value, buckets) {
  const number = Number(value);
  if (!Number.isFinite(number)) return undefined;
  return buckets.find(({ max }) => number <= max)?.label || buckets[buckets.length - 1].label;
}

function scoreBucket(value) {
  return bucketNumber(value, [
    { max: 20, label: "0-20" },
    { max: 40, label: "21-40" },
    { max: 60, label: "41-60" },
    { max: 80, label: "61-80" },
    { max: 100, label: "81-100" }
  ]);
}

function confidenceBucket(value) {
  return bucketNumber(value, [
    { max: 40, label: "low" },
    { max: 70, label: "medium" },
    { max: 100, label: "high" }
  ]);
}

function normalizeSourceType(value) {
  const source = String(value || "").trim().toLowerCase();
  if (["text", "screenshot", "manual_review"].includes(source)) return source;
  if (source === "ocr") return "screenshot";
  return undefined;
}

function normalizeBoolean(value) {
  if (value === true) return true;
  if (value === false) return false;
  return undefined;
}

function sanitizeValue(key, value) {
  if (value === null || value === undefined) return undefined;
  if (key === "score_bucket") return scoreBucket(value) || String(value);
  if (key === "confidence_bucket" || key === "extraction_confidence_bucket") return confidenceBucket(value) || String(value);
  if (key === "source_type") return normalizeSourceType(value);
  if (key === "clicked_share" || key === "clicked_upgrade") return normalizeBoolean(value);
  if (key === "analysis_count") {
    const count = Number(value);
    return Number.isFinite(count) && count >= 0 ? Math.min(Math.round(count), 1_000_000) : undefined;
  }
  if (key === "timestamp") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
  }
  if (key === "anonymous_session_id" || key === "error_code") {
    const stringValue = String(value).trim().slice(0, 80);
    if (!stringValue || EMAIL_PATTERN.test(stringValue) || PHONE_PATTERN.test(stringValue)) return undefined;
    return stringValue.replace(/[^a-zA-Z0-9_:.@-]/g, "_");
  }
  return undefined;
}

function sanitizeMetadata(metadata = {}) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return {};

  return Object.entries(metadata).reduce((safe, [key, value]) => {
    if (!ALLOWED_METADATA_KEYS.has(key)) return safe;
    if (BLOCKED_KEY_PATTERN.test(key)) return safe;
    if (typeof value === "string" && (EMAIL_PATTERN.test(value) || PHONE_PATTERN.test(value))) return safe;
    const safeValue = sanitizeValue(key, value);
    if (safeValue !== undefined) safe[key] = safeValue;
    return safe;
  }, {});
}

function trackSafeEvent(eventName, metadata = {}) {
  const safeEventName = String(eventName || "unknown")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.:-]/g, "_")
    .slice(0, 80) || "unknown";
  const safeMetadata = sanitizeMetadata({
    ...metadata,
    timestamp: metadata.timestamp || new Date().toISOString()
  });

  const event = {
    eventName: safeEventName,
    metadata: safeMetadata
  };

  console.log(JSON.stringify({
    level: "info",
    message: "Safe analytics event",
    eventName: safeEventName,
    metadata: safeMetadata
  }));

  return event;
}

module.exports = {
  trackSafeEvent,
  sanitizeMetadata,
  scoreBucket,
  confidenceBucket,
  normalizeSourceType
};
