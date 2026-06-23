import { runFakeProvider } from "@/lib/ai/providers/fake-provider";
import { runMockLocalProvider } from "@/lib/ai/providers/mock-local-provider";
import { runRealProvider } from "@/lib/ai/providers/real-provider";
import type { AIProviderRequest, AIProviderResponse } from "@/lib/ai/providers/ai-provider-types";
import type { AIConsentSettings, SubscriptionState } from "@/lib/types/nexus-types";

export async function routeAIProvider(
  request: AIProviderRequest,
  consent: AIConsentSettings | undefined,
  options?: {
    subscription?: SubscriptionState;
    clientSessionId?: string;
  }
): Promise<AIProviderResponse> {
  if (consent?.realAIEnabled && consent.providerMode === "fake-provider") {
    return runFakeProvider(request);
  }

  if (consent?.realAIEnabled && consent.providerMode === "real-provider") {
    try {
      if (!options?.clientSessionId) {
        throw new Error("Missing local session id.");
      }

      return await runRealProvider(request, {
        consent,
        subscription: options.subscription,
        clientSessionId: options.clientSessionId
      });
    } catch {
      const fallback = await runFakeProvider(request);
      return {
        ...fallback,
        fallbackUsed: true
      };
    }
  }

  return runMockLocalProvider(request);
}
