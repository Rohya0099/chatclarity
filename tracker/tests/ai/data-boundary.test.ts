import { describe, expect, it } from "vitest";
import { buildSafeAIContext, redactSensitiveText } from "@/lib/ai/data-boundary";
import { makeState } from "@/tests/utils/state";

describe("AI data boundary", () => {
  it("builds an allowlisted context and excludes unknown fields", () => {
    const state = {
      ...makeState(),
      secretToken: "sk-1234567890",
      tasks: [
        {
          ...makeState().tasks[0],
          title: "Email me at person@example.com <script>",
          completed: false
        }
      ]
    };
    const context = buildSafeAIContext(state);

    expect(context.activeTasks[0].title).toContain("[redacted-email]");
    expect(JSON.stringify(context)).not.toContain("secretToken");
    expect(JSON.stringify(context)).not.toContain("<script>");
  });

  it("redacts emails phones long numbers and obvious secrets", () => {
    const text = redactSensitiveText(
      "person@example.com +1 555 123 4567 123456789 tokenabcdefghi <x>"
    );

    expect(text).toContain("[redacted-email]");
    expect(text).toContain("[redacted-phone]");
    expect(text).toContain("[redacted-secret]");
    expect(text).not.toContain("<");
  });
});
