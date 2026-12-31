export const CLOSES_AT = "2026-12-31T13:50:00-03:00";
export const REVEALS_AT = "2026-12-31T13:55:00-03:00";

export type Phase = "voting" | "closed" | "results";

export function isPhase(value: unknown): value is Phase {
  return value === "voting" || value === "closed" || value === "results";
}

export function phaseAt(now: number): Phase {
  if (now >= Date.parse(REVEALS_AT)) return "results";
  return now >= Date.parse(CLOSES_AT) ? "closed" : "voting";
}
