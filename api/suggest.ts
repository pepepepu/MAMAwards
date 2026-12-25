interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
}

export const CATEGORY_LIMIT = 120;

const SUBJECT = "Nova sugestão de categoria — MAMAwards 2026";
const DEFAULT_SENDER = "MAMAwards 2026 <onboarding@resend.dev>";

function readBody(request: ApiRequest): Record<string, unknown> {
  try {
    const body = typeof request.body === "string" ? JSON.parse(request.body) : request.body;
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatMoment(value: unknown): string {
  const parsed = typeof value === "string" ? new Date(value) : new Date();
  const moment = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(moment);
}

export default async function handler(request: ApiRequest, response: ApiResponse): Promise<void> {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Método não permitido" });
    return;
  }

  const body = readBody(request);
  const category = cleanText(body.category);
  if (category === "" || category.length > CATEGORY_LIMIT) {
    response.status(400).json({ error: "Categoria inválida" });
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
        subject: SUBJECT,
        text: `Categoria: ${category}\nEnviada em: ${formatMoment(body.sentAt)} (horário de Brasília)`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!delivery.ok) {
      console.error(`Falha no envio da sugestão: ${delivery.status}`);
      response.status(502).json({ error: "Não foi possível enviar" });
      return;
    }
  } catch {
    console.error("Falha de rede no envio da sugestão");
    response.status(502).json({ error: "Não foi possível enviar" });
    return;
  }

  response.status(200).json({ ok: true });
}
