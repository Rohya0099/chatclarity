import { randomBytes, randomUUID } from "crypto";

export const NEXUS_SESSION_COOKIE = "nexus_session_id";

export type ServerSession = {
  sessionId: string;
  setCookie?: string;
};

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function parseCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;

  return header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function isValidSessionId(value: string | undefined): value is string {
  return Boolean(value && /^[a-zA-Z0-9_-]{24,96}$/.test(value));
}

function secureRandomSessionId(): string {
  return randomBytes(32).toString("base64url");
}

function createSessionId(): string {
  if (typeof randomUUID === "function") {
    return randomUUID().replace(/-/g, "");
  }

  return secureRandomSessionId();
}

export function getOrCreateServerSessionId(request: Request): ServerSession {
  const existing = parseCookie(request.headers.get("cookie"), NEXUS_SESSION_COOKIE);

  if (isValidSessionId(existing)) {
    return { sessionId: existing };
  }

  const sessionId = createSessionId();
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";

  return {
    sessionId,
    setCookie: `${NEXUS_SESSION_COOKIE}=${sessionId}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${secure}`
  };
}
