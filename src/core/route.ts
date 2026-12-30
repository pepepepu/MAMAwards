import { QUESTIONS } from "./ballot.ts";
import type { Phase } from "./schedule.ts";

export interface Progress {
  email: string;
  votes: readonly (string | null)[];
  sent: boolean;
}

export interface Access {
  unlocked: boolean;
  ready: boolean;
}

export const PATHS = {
  opening: "/",
  email: "/email",
  review: "/revisao",
  sent: "/enviado",
  closed: "/encerrada",
  unlock: "/resultados",
  upload: "/resultados/arquivo",
} as const;

export const REVEAL_STEPS = QUESTIONS.length * 2;

export function questionPath(index: number): string {
  return `/votacao/${index + 1}`;
}

export function questionIndex(path: string): number | null {
  const match = /^\/votacao\/([1-9]\d?)$/.exec(path);
  const index = match ? Number(match[1]) - 1 : -1;
  return index >= 0 && index < QUESTIONS.length ? index : null;
}

export function pendingPath({ votes }: Progress): string {
  const pending = votes.indexOf(null);
  return pending === -1 ? PATHS.review : questionPath(pending);
}

export function pathAfter(index: number, progress: Progress): string {
  return progress.votes.includes(null) && index + 1 < QUESTIONS.length ? questionPath(index + 1) : pendingPath(progress);
}

export function revealPath(step: number): string {
  return `/resultados/${Math.floor(step / 2) + 1}/${step % 2 === 0 ? "pergunta" : "resposta"}`;
}

export function revealStep(path: string): number | null {
  const match = /^\/resultados\/([1-9]\d?)\/(pergunta|resposta)$/.exec(path);
  const step = match ? (Number(match[1]) - 1) * 2 + (match[2] === "resposta" ? 1 : 0) : -1;
  return step >= 0 && step < REVEAL_STEPS ? step : null;
}

function resolveResults(path: string, { unlocked, ready }: Access): string {
  if (!unlocked) return PATHS.unlock;
  return ready && revealStep(path) !== null ? path : PATHS.upload;
}

function resolveVoting(path: string, progress: Progress): string {
  if (progress.sent) return PATHS.sent;
  if (path === PATHS.opening || path === PATHS.email) return path;
  if (progress.email === "") return PATHS.email;
  const pending = progress.votes.indexOf(null);
  const index = questionIndex(path);
  if (index !== null && (pending === -1 || index <= pending)) return path;
  return pendingPath(progress);
}

export function resolvePath(requested: string, phase: Phase, progress: Progress, access: Access): string {
  const path = requested.replace(/\/+$/, "") || PATHS.opening;
  if (phase === "closed") return PATHS.closed;
  return phase === "results" ? resolveResults(path, access) : resolveVoting(path, progress);
}
