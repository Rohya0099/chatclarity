import { describe, expect, it } from "vitest";
import {
  getNexusState,
  NEXUS_STORAGE_KEY,
  replaceNexusState,
  saveNexusState
} from "@/lib/storage/local-storage";
import { makeState } from "@/tests/utils/state";

describe("local storage safety", () => {
  it("returns null for empty localStorage", () => {
    expect(getNexusState()).toBeNull();
  });

  it("removes corrupted localStorage without throwing", () => {
    window.localStorage.setItem(NEXUS_STORAGE_KEY, "{bad json");
    expect(getNexusState()).toBeNull();
    expect(window.localStorage.getItem(NEXUS_STORAGE_KEY)).toBeNull();
  });

  it("uses only the nexus_local_state key", () => {
    const state = makeState();
    saveNexusState(state);
    expect(window.localStorage.length).toBe(1);
    expect(window.localStorage.key(0)).toBe(NEXUS_STORAGE_KEY);
  });

  it("replaceNexusState normalizes and persists current state", () => {
    const state = makeState();
    state.tasks[0].completed = true;
    const replaced = replaceNexusState(state);
    expect(replaced?.stats.xp).toBeGreaterThan(0);
    expect(getNexusState()?.profile.displayName).toBe("Tester");
  });

  it("sanitizes user text and drops unknown top-level fields", () => {
    const state = {
      ...makeState(),
      unexpected: "<script>alert(1)</script>",
      tasks: [
        {
          ...makeState().tasks[0],
          title: "  <script>Study</script>  "
        }
      ]
    };

    saveNexusState(state as ReturnType<typeof makeState>);
    const raw = window.localStorage.getItem(NEXUS_STORAGE_KEY);
    const stored = raw ? JSON.parse(raw) : null;

    expect(stored.unexpected).toBeUndefined();
    expect(stored.tasks[0].title).toBe("scriptStudy/script");
  });
});
