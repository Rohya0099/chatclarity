export type MomentumState =
  | "Starting"
  | "Building"
  | "Focused"
  | "Consistent"
  | "Locked In";

export type EvolutionStage =
  | "Starting"
  | "Building"
  | "Evolving"
  | "Locked In";

export function getMomentumState(score: number): MomentumState {
  if (score >= 850) return "Locked In";
  if (score >= 650) return "Consistent";
  if (score >= 420) return "Focused";
  if (score >= 180) return "Building";
  return "Starting";
}

export function getEvolutionStage(score: number): EvolutionStage {
  if (score >= 780) return "Locked In";
  if (score >= 460) return "Evolving";
  if (score >= 180) return "Building";
  return "Starting";
}

export function getMomentumMessage(momentum: MomentumState): string {
  switch (momentum) {
    case "Locked In":
      return "Your system is holding strong. Protect the rhythm.";
    case "Consistent":
      return "Consistency is forming. Keep the daily rhythm steady.";
    case "Focused":
      return "Your focus is taking shape. Complete the next small action.";
    case "Building":
      return "Momentum is building. Repeat one useful action today.";
    default:
      return "Start with one task. Let the system learn your rhythm.";
  }
}
