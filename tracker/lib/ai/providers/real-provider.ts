import type { AIProviderRequest, AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";
import type { AIConsentSettings, SubscriptionState } from "@/lib/types/nexus-types";

function normalizeProviderPayload(value: unknown): AIProviderResponse {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid real provider response.");
  }

  const response = value as AIProviderResponse;
  if (!response.output || response.provider !== "real-provider") {
    throw new Error("Invalid real provider payload.");
  }

  return response;
}

export async function runRealProvider(
  request: AIProviderRequest,
  _options: {
    consent: AIConsentSettings;
    subscription?: SubscriptionState;
    clientSessionId: string;
  }
): Promise<AIProviderResponse> {
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-nexus-approved-request": "local-approved-v1"
    },
    body: JSON.stringify({
      request
    })
  });

  if (!response.ok) {
    throw new Error("Real provider bridge failed.");
  }

  return normalizeProviderPayload(await response.json());
}
