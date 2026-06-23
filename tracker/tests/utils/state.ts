import { createInitialState } from "@/lib/storage/local-storage";
import type {
  NexusLocalState,
  UserMode,
  UserPersona,
  UserProfile
} from "@/lib/types/nexus-types";

export function makeProfile(
  persona: UserPersona = "Student",
  mode: UserMode = "simple"
): UserProfile {
  return {
    persona,
    mode,
    displayName: "Tester",
    lifeFocus: "Stability",
    onboardingCompleted: true,
    createdAt: "2026-05-18T00:00:00.000Z",
    updatedAt: "2026-05-18T00:00:00.000Z"
  };
}

export function makeState(): NexusLocalState {
  return createInitialState(makeProfile());
}
