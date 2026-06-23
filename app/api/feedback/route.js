const { saveFeedback } = require("../../../lib/feedback-store");

const runtime = "nodejs";
const requestBodyLimitBytes = 8 * 1024;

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
  let body;

  try {
    body = await readJsonBody(req);
  } catch (error) {
    if (error.code === "body_too_large") {
      return cleanError(413, "body_too_large", "Feedback is too large.");
    }
    return cleanError(400, "invalid_json", "Request body must be valid JSON.");
  }

  try {
    const result = await saveFeedback({
      feedback_type: body.feedback_type,
      issue: body.issue,
      comment: body.comment,
      anonymous_session_id: body.anonymous_session_id
    });

    console.log(JSON.stringify({
      level: "info",
      message: "Feedback submitted",
      storage: result.storage,
      persisted: result.persisted,
      fallback_reason: result.fallback_reason,
      feedback_type: result.entry.feedback_type,
      issue: result.entry.issue
    }));

    return jsonResponse({
      meta: { status: "success" },
      data: { saved: true }
    });
  } catch (error) {
    return cleanError(400, error.code || "invalid_feedback", error.message || "Feedback could not be saved.");
  }
}

module.exports = {
  POST,
  runtime
};
