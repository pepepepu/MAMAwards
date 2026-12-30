import { isResults, type Results } from "../core/results.ts";
import { isLocal } from "./votes.ts";

export const SHOW_KEY = "mamawards-2026-resultados";

export interface Show {
  unlocked: boolean;
  results: Results | null;
}

export type UnlockResult = "open" | "wrong" | "early" | "failed";

export function loadShow(): Show {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(SHOW_KEY) ?? "null") as Partial<Show> | null;
    return { unlocked: stored?.unlocked === true, results: isResults(stored?.results) ? stored.results : null };
  } catch {
    return { unlocked: false, results: null };
  }
}

export function saveShow(show: Show): void {
  try {
    window.sessionStorage.setItem(SHOW_KEY, JSON.stringify(show));
  } catch {
    return;
  }
}

export async function unlockShow(passphrase: string): Promise<UnlockResult> {
  if (isLocal()) return "open";
  try {
    const response = await fetch("/api/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passphrase }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 401) return "wrong";
    if (response.status === 403) return "early";
    return response.ok ? "open" : "failed";
  } catch {
    return "failed";
  }
}
