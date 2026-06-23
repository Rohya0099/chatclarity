const { emitEvent, registerAutomationController } = require("../../../../automation/event-bus");
const { handleEvent } = require("../../../../automation/automation-controller");

let registered = false;
const eventRateLimitStore = new Map();
const EVENT_RATE_LIMIT_PER_MINUTE = 100;

function ensureAutomationRegistered() {
  if (registered) return;
  registerAutomationController(handleEvent);
  registered = true;
}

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
  const current = eventRateLimitStore.get(ip) || { count: 0, resetAt: now + windowMs };

  if (current.resetAt <= now) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }

  current.count += 1;
  eventRateLimitStore.set(ip, current);

  for (const [key, data] of eventRateLimitStore.entries()) {
    if (data.resetAt <= now) eventRateLimitStore.delete(key);
  }

  return current.count > EVENT_RATE_LIMIT_PER_MINUTE;
}

async function POST(req) {
  try {
    if (isRateLimited(req)) {
      return safeError("Too many requests. Please wait and try again.", 429);
    }

    ensureAutomationRegistered();
    const body = await req.json();
    const type = typeof body?.type === "string" ? body.type.trim().toUpperCase() : "";
    const payload = body?.payload && typeof body.payload === "object" ? body.payload : {};

    if (!type) {
      return safeError("Missing event type", 400);
    }

    const result = await emitEvent(type, payload, {
      source: "next-api",
      requestId: req.headers.get("x-request-id") || null
    });

    return Response.json({
      success: true,
      eventId: result.event.id,
      duplicate: result.duplicate
    });
  } catch (error) {
    console.error(JSON.stringify({
      level: "error",
      message: "Automation event route failed",
      error: error instanceof Error ? error.message : "Unknown error",
      timestamp: new Date().toISOString()
    }));

    return safeError("Server error", 500);
  }
}

module.exports = {
  POST
};
