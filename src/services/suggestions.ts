export const CATEGORY_MAX = 120;

export interface Suggestion {
  category: string;
  sentAt: string;
}

export type SuggestionResult = "sent" | "local" | "empty" | "failed";

export function cleanCategory(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, CATEGORY_MAX).trim();
}

export async function sendSuggestion(value: string): Promise<SuggestionResult> {
  const category = cleanCategory(value);
  if (category === "") return "empty";
  const configured = import.meta.env.VITE_SUGGESTIONS_ENDPOINT;
  if (import.meta.env.DEV && !configured) return "local";
  const suggestion: Suggestion = { category, sentAt: new Date().toISOString() };
  try {
    const response = await fetch(configured || "/api/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(suggestion),
      signal: AbortSignal.timeout(15000),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
