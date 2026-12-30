import { QUESTIONS, cleanEmail, isEmail, isOpen, readAnswer } from "../core/ballot.ts";

export const STORAGE_KEY = "mamawards-2026";
const EDITION = 2;

export interface Ballot {
  email: string;
  votes: (string | null)[];
  sent: boolean;
}

export type SendResult = "sent" | "local" | "closed" | "failed";

export function emptyBallot(): Ballot {
  return { email: "", votes: QUESTIONS.map(() => null), sent: false };
}

export function loadBallot(): Ballot {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as (Partial<Ballot> & { edition?: number }) | null;
    if (!stored) return emptyBallot();
    const email = cleanEmail(stored.email);
    const votes: unknown[] = Array.isArray(stored.votes) ? stored.votes : [];
    const sent = stored.sent === true;
    const outdated = !sent && stored.edition !== EDITION;
    return {
      email: isEmail(email) ? email : "",
      votes: QUESTIONS.map((_, index) => (outdated && isOpen(index) ? null : readAnswer(index, votes[index]))),
      sent,
    };
  } catch {
    return emptyBallot();
  }
}

export function saveBallot(ballot: Ballot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...ballot, edition: EDITION }));
  } catch {
    return;
  }
}

export function isLocal(): boolean {
  return import.meta.env.DEV && !import.meta.env.VITE_VOTES_ENDPOINT;
}

export async function sendBallot({ email, votes }: Ballot): Promise<SendResult> {
  if (isLocal()) return "local";
  try {
    const response = await fetch(import.meta.env.VITE_VOTES_ENDPOINT || "/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, votes }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 403) return "closed";
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
