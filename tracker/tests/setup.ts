import { beforeEach, vi } from "vitest";

beforeEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
});
