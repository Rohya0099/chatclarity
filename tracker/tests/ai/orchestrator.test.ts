import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { runAIAgent, runDailyAISet } from "@/lib/ai/orchestrator";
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

describe("AI orchestrator", () => {
  it("routes agents and returns valid outputs", () => {
    const state = makeState();
    const output = runAIAgent("morning_brief", state);

    expect(output.sourceAgent).toBe("morning-brief-agent");
    expect(output.safetyStatus).toBe("safe");
    expect(output.recommendations.length).toBeGreaterThan(0);
    expect(output.confidence).toBeGreaterThanOrEqual(0);
    expect(output.confidence).toBeLessThanOrEqual(1);
  });

  it("runs the daily local AI set", () => {
    expect(runDailyAISet(makeState())).toHaveLength(4);
  });

  it("local orchestrator does not use network or provider APIs directly", () => {
    const text = [join(process.cwd(), "lib", "ai", "orchestrator.ts"), join(process.cwd(), "lib", "ai", "agents")]
      .flatMap((path) => statSync(path).isDirectory() ? sourceFiles(path) : [path])
      .filter((file) => /\.(ts|tsx|js|jsx|mjs)$/.test(file))
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");

    expect(text).not.toMatch(/fetch\s*\(/);
    expect(text).not.toMatch(/\baxios\b/);
    expect(text).not.toMatch(/\bWebSocket\b/);
    expect(text).not.toMatch(/\bgroq\b/i);
    expect(text).not.toMatch(/\bopenai\b/i);
    expect(text).not.toMatch(/\banthropic\b/i);
  });
});
