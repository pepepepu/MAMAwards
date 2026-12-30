import { createHash, timingSafeEqual } from "node:crypto";
import { phaseAt } from "../src/core/schedule.js";

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
}

function readPassphrase(request: ApiRequest): string {
  try {
    const body: unknown = typeof request.body === "string" ? JSON.parse(request.body) : request.body;
    const value = (body as { passphrase?: unknown } | null | undefined)?.passphrase;
    return typeof value === "string" ? value.trim() : "";
  } catch {
    return "";
  }
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value.normalize("NFC")).digest();
}

export default function handler(request: ApiRequest, response: ApiResponse): void {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Método não permitido" });
    return;
  }

  if (phaseAt(Date.now()) !== "results") {
    response.status(403).json({ error: "Resultados ainda fechados" });
    return;
  }

  const expected = process.env.RESULTS_PASSPHRASE?.trim();
  if (!expected) {
    console.error("RESULTS_PASSPHRASE não configurada");
    response.status(500).json({ error: "Resultados indisponíveis" });
    return;
  }

  if (!timingSafeEqual(digest(readPassphrase(request)), digest(expected))) {
    response.status(401).json({ error: "Palavra-passe incorreta" });
    return;
  }

  response.status(200).json({ ok: true });
}
