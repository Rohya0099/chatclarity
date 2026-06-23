import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { routeAIProvider } from "@/lib/ai/providers/provider-router";
import { makeState } from "@/tests/utils/state";

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  });
}

describe("provider router", () => {
  it("falls back to mock local when real prep is disabled", async () => {
    const state = makeState();
    const context = buildConsentFilteredAIContext(state, state.aiConsent);
    const response = await routeAIProvider(
      { actionType: "daily_coach", context, requestId: "r1" },
      state.aiConsent
    );

    expect(response.provider).toBe("mock-local");
  });

  it("uses fake provider only when consent enables it", async () => {
    const state = makeState();
    const consent = {
      ...state.aiConsent!,
      realAIEnabled: true,
      providerMode: "fake-provider" as const
    };
    const context = buildConsentFilteredAIContext({ ...state, aiConsent: consent }, consent);
    const response = await routeAIProvider(
      { actionType: "daily_coach", context, requestId: "r2" },
      consent
    );

    expect(response.provider).toBe("fake-provider");
  });

  it("fake provider source contains no network primitives", () => {
    const text = sourceFiles(join(process.cwd(), "lib", "ai", "providers"))
      .filter((file) => file.endsWith("fake-provider.ts"))
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");

    expect(text).not.toMatch(/fetch\s*\(/);
    expect(text).not.toMatch(/\baxios\b/);
    expect(text).not.toMatch(/\bWebSocket\b/);
  });
});
