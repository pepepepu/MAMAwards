import { QUESTIONS, cleanEmail, isEmail, readAnswer } from "../src/core/ballot.js";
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

const DEFAULT_SENDER = "MAMAwards 2026 <onboarding@resend.dev>";

function readBody(request: ApiRequest): Record<string, unknown> {
  try {
    const body = typeof request.body === "string" ? JSON.parse(request.body) : request.body;
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function readVotes(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length !== QUESTIONS.length) return null;
  const votes = value.map((vote, index) => readAnswer(index, vote));
  return votes.every((vote) => vote !== null) ? votes : null;
}

function formatMoment(moment: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(moment);
}

function writeMessage(email: string, votes: string[]): string {
  const answers = QUESTIONS.map((question, index) => `${index + 1}. ${question}\n${votes[index]}`);
  return [`E-mail: ${email}\nEnviado em: ${formatMoment(new Date())} (horário de Brasília)`, ...answers].join("\n\n");
}

export default async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Método não permitido" });
    return;
  }

  if (phaseAt(Date.now()) !== "voting") {
    response.status(403).json({ error: "Votação encerrada" });
    return;
  }

  const body = readBody(request);
  const email = cleanEmail(body.email);
  const votes = readVotes(body.votes);
  if (!isEmail(email) || !votes) {
    response.status(400).json({ error: "Votos inválidos" });
    return;
  }

  const key = process.env.RESEND_API_KEY;
  const recipient = process.env.SUGGESTIONS_TO_EMAIL;
  if (!key || !recipient) {
    response.status(500).json({ error: "Envio indisponível" });
    return;
  }

  try {
    const delivery = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.SUGGESTIONS_FROM_EMAIL || DEFAULT_SENDER,
        to: [recipient],
        subject: `Votos de ${email} — MAMAwards 2026`,
        text: writeMessage(email, votes),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!delivery.ok) {
      console.error(`Falha no envio dos votos: ${delivery.status}`);
      response.status(502).json({ error: "Não foi possível enviar" });
      return;
    }
  } catch {
    console.error("Falha de rede no envio dos votos");
    response.status(502).json({ error: "Não foi possível enviar" });
    return;
  }

  response.status(200).json({ ok: true });
}
