import { describe, expect, it } from "vitest";
import { createBackupPayload } from "@/lib/backup/export-backup";
import {
  previewBackupPayload,
  validateBackupPayload
} from "@/lib/backup/import-backup";
import { makeState } from "@/tests/utils/state";

describe("backup import/export", () => {
  it("creates a NEXUS backup payload", () => {
    const payload = createBackupPayload(makeState());
    expect(payload.app).toBe("NEXUS");
    expect(payload.version).toBeTruthy();
    expect(payload.exportedAt).toBeTruthy();
    expect(payload.data.profile.persona).toBe("Student");
  });

  it("rejects non-NEXUS JSON", () => {
    expect(() => validateBackupPayload({ app: "OTHER" })).toThrow();
  });

  it("rejects unknown backup structures", () => {
    const payload = createBackupPayload(makeState());

    expect(() =>
      validateBackupPayload({
        ...payload,
        apiKey: "should-not-import"
      })
    ).toThrow("unsupported structure");
    expect(() =>
      validateBackupPayload({
        ...payload,
        data: {
          ...payload.data,
          injected: "<script>alert(1)</script>"
        }
      })
    ).toThrow("unsupported structure");
  });

  it("previews valid backup counts", () => {
    const payload = validateBackupPayload(createBackupPayload(makeState()));
    const preview = previewBackupPayload(payload);
    expect(preview.tasks).toBeGreaterThan(0);
    expect(preview.habits).toBeGreaterThan(0);
  });
});
