import { NextResponse } from "next/server";
import { logAIUsage } from "@/lib/ai/usage-log";
import { runOpenAIChatCompletion } from "@/lib/ai/providers/server-provider";
import { checkAIRouteRateLimit } from "@/lib/security/rate-limit";
import { getOrCreateServerSessionId, type ServerSession } from "@/lib/security/session-id";
import { getServerPlan } from "@/lib/subscription/server-subscription";
import { validateAIRouteRequest } from "@/lib/validation/ai-request";
import type { AIContext } from "@/lib/ai/types/ai-types";

export const runtime = "nodejs";
export const MAX_TOKENS_PER_REQUEST = 4_000;

function applySecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function withSessionCookie(response: NextResponse, session: ServerSession) {
  if (session.setCookie) {
    response.headers.append("Set-Cookie", session.setCookie);
  }

  return applySecurityHeaders(response);
}

function safeError(message: string, status: number, session?: ServerSession) {
  const response = NextResponse.json({ error: message }, { status });
  return session ? withSessionCookie(response, session) : applySecurityHeaders(response);
}

function estimateContextTokensStrict(context: AIContext): number | null {
  try {
    const serialized = JSON.stringify(context);
    if (!serialized) return null;

    const estimate = Math.ceil(serialized.length / 3) + 256;
    return Number.isFinite(estimate) && estimate > 0 ? estimate : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (request.headers.get("x-nexus-approved-request") !== "local-approved-v1") {
    return safeError("Approved request header missing.", 403);
  }

  const session = getOrCreateServerSessionId(request);
  let actionType: ReturnType<typeof validateAIRouteRequest>["request"]["actionType"] | undefined;
  let estimatedTokens = 0;

  try {
    const validated = validateAIRouteRequest(await request.json());
    const plan = getServerPlan(session.sessionId);
    actionType = validated.request.actionType;
    const strictEstimate = estimateContextTokensStrict(validated.request.context);

    if (strictEstimate === null) {
      logAIUsage({
        sessionId: session.sessionId,
        actionType: validated.request.actionType,
        tokenEstimate: 0,
        status: "failure"
      });
      return safeError("AI request token estimate is uncertain. Reduce context and try again.", 413, session);
    }

    estimatedTokens = strictEstimate;

    const limit = checkAIRouteRateLimit({
      sessionId: session.sessionId,
      subscription: plan
    });

    if (!limit.allowed) {
      logAIUsage({
        sessionId: session.sessionId,
        actionType: validated.request.actionType,
        tokenEstimate: estimatedTokens,
        status: "failure"
      });
      return safeError(limit.message ?? "AI limit reached. Local fallback is still available.", 429, session);
    }

    if (estimatedTokens > MAX_TOKENS_PER_REQUEST) {
      logAIUsage({
        sessionId: session.sessionId,
        actionType: validated.request.actionType,
        tokenEstimate: estimatedTokens,
        status: "failure"
      });
      return safeError("AI request is too large. Reduce consent categories and try again.", 413, session);
    }

    const response = await runOpenAIChatCompletion(validated.request);
    logAIUsage({
      sessionId: session.sessionId,
      actionType: validated.request.actionType,
      tokenEstimate: estimatedTokens,
      status: "success"
    });
    return withSessionCookie(NextResponse.json(response), session);
  } catch (error) {
    if (actionType) {
      logAIUsage({
        sessionId: session.sessionId,
        actionType,
        tokenEstimate: estimatedTokens,
        status: "failure"
      });
    }

    const message = error instanceof Error ? error.message : "AI request failed.";
    const status =
      message.includes("Malformed") ||
      message.includes("Invalid") ||
      message.includes("Missing") ||
      message.includes("required") ||
      message.includes("large")
        ? 400
        : 502;
    return safeError(status === 400 ? message : "Real AI is unavailable. Local fallback is still available.", status, session);
  }
}
