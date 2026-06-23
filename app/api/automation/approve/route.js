const { handleApprovalDecision } = require("../../../../automation/approval-handler");

const approvalRateLimitStore = new Map();
const APPROVAL_RATE_LIMIT_PER_MINUTE = 30;

function safeError(message, status) {
  return Response.json({ error: message }, { status });
}

function getClientIp(req) {
  const forwardedFor = String(req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const realIp = String(req.headers.get("x-real-ip") || "").trim();
  return forwardedFor || realIp || "unknown";
}

function isRateLimited(req) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const ip = getClientIp(req);
  const current = approvalRateLimitStore.get(ip) || { count: 0, resetAt: now + windowMs };

  if (current.resetAt <= now) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }

  current.count += 1;
  approvalRateLimitStore.set(ip, current);

  for (const [key, data] of approvalRateLimitStore.entries()) {
    if (data.resetAt <= now) approvalRateLimitStore.delete(key);
  }

  return current.count > APPROVAL_RATE_LIMIT_PER_MINUTE;
}

async function POST(req) {
  try {
    if (isRateLimited(req)) {
      return safeError("Too many approval requests. Please wait and try again.", 429);
    }

    const body = await req.json();
    const approvalId = typeof body?.approvalId === "string" ? body.approvalId.trim() : "";
    const action = typeof body?.action === "string" ? body.action.trim().toLowerCase() : "";

    const result = await handleApprovalDecision({ approvalId, action });
    if (!result.success) {
      return safeError(result.error || "Approval failed", result.statusCode || 400);
    }

    return Response.json({
      success: true,
      status: result.status
    });
  } catch (err) {
    console.error(JSON.stringify({
      level: "error",
      message: "Approval error",
      error: err instanceof Error ? err.message : "Unknown error",
      timestamp: new Date().toISOString()
    }));

    return safeError("Server error", 500);
  }
}

module.exports = {
  POST
};
