"use strict";

const { createClient } = require("@supabase/supabase-js");

const fallbackEntries = [];
const MAX_FALLBACK_ENTRIES = 500;
const SUPABASE_TIMEOUT_MS = 5000;
const ALLOWED_TYPES = new Set(["helpful", "not_helpful"]);
const ALLOWED_ISSUES = new Set([
  "",
  "Attraction score",
  "Ghosting risk",
  "Reply suggestion",
  "Chat extraction",
  "Other"
]);
const BLOCKED_TEXT_PATTERN = /(^|\n)\s*(me|them|speaker\s?[ab])\s*:|whatsapp|instagram|ocr|screenshot|image|chat content|raw text|analysis payload/i;

let supabaseClient = null;

function cleanToken(value, maxLength = 80) {
  return String(value || "")
    .trim()
    .slice(0, maxLength)
    .replace(/[^a-zA-Z0-9_:.@-]/g, "_");
}

function cleanComment(value) {
  const comment = String(value || "").replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, 500);
  if (!comment || BLOCKED_TEXT_PATTERN.test(comment)) return "";
  return comment;
}

function sanitizeFeedback(input = {}) {
  const feedbackType = ALLOWED_TYPES.has(input.feedback_type) ? input.feedback_type : "";
  const issue = ALLOWED_ISSUES.has(input.issue) ? input.issue : "";
  const anonymousSessionId = cleanToken(input.anonymous_session_id);

  if (!feedbackType) {
    const error = new Error("Invalid feedback type.");
    error.code = "invalid_feedback_type";
    throw error;
  }

  if (!anonymousSessionId) {
    const error = new Error("Missing anonymous session id.");
    error.code = "missing_session";
    throw error;
  }

  return {
    feedback_type: feedbackType,
    issue,
    comment: cleanComment(input.comment),
    anonymous_session_id: anonymousSessionId,
    created_at: new Date().toISOString()
  };
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) return null;
  if (supabaseClient) return supabaseClient;

  supabaseClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
  return supabaseClient;
}

async function withTimeout(promise, timeoutMs) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      const error = new Error("Supabase feedback write timed out.");
      error.code = "supabase_timeout";
      reject(error);
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
}

function saveFallback(entry, reason) {
  const fallbackEntry = {
    id: `fallback_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    ...entry
  };
  fallbackEntries.unshift(fallbackEntry);
  if (fallbackEntries.length > MAX_FALLBACK_ENTRIES) fallbackEntries.length = MAX_FALLBACK_ENTRIES;

  return {
    entry: fallbackEntry,
    persisted: false,
    storage: "memory_fallback",
    fallback_reason: reason
  };
}

async function saveFeedback(input) {
  const entry = sanitizeFeedback(input);
  const supabase = getSupabaseClient();

  if (!supabase) {
    return saveFallback(entry, "supabase_env_missing");
  }

  try {
    const { data, error } = await withTimeout(
      supabase
        .from("feedback")
        .insert(entry)
        .select("id, feedback_type, issue, comment, anonymous_session_id, created_at")
        .single(),
      SUPABASE_TIMEOUT_MS
    );

    if (error) {
      return saveFallback(entry, error.code || "supabase_insert_failed");
    }

    return {
      entry: data,
      persisted: true,
      storage: "supabase"
    };
  } catch (error) {
    return saveFallback(entry, error.code || "supabase_unavailable");
  }
}

async function getFeedbackCount() {
  const supabase = getSupabaseClient();
  const fallbackCount = fallbackEntries.length;

  if (!supabase) {
    return {
      storage: "memory_fallback",
      configured: false,
      persisted_count: null,
      fallback_count: fallbackCount,
      status: "supabase_env_missing"
    };
  }

  try {
    const { count, error } = await withTimeout(
      supabase
        .from("feedback")
        .select("id", { count: "exact", head: true }),
      SUPABASE_TIMEOUT_MS
    );

    if (error) {
      return {
        storage: "memory_fallback",
        configured: true,
        persisted_count: null,
        fallback_count: fallbackCount,
        status: error.code || "supabase_count_failed"
      };
    }

    return {
      storage: "supabase",
      configured: true,
      persisted_count: Number(count || 0),
      fallback_count: fallbackCount,
      status: "ok"
    };
  } catch (error) {
    return {
      storage: "memory_fallback",
      configured: true,
      persisted_count: null,
      fallback_count: fallbackCount,
      status: error.code || "supabase_unavailable"
    };
  }
}

function listFallbackFeedback() {
  return fallbackEntries.slice();
}

module.exports = {
  saveFeedback,
  getFeedbackCount,
  listFallbackFeedback,
  sanitizeFeedback
};
