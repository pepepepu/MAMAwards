import { beforeEach, describe, expect, it, vi } from "vitest";
import handler, { CATEGORY_LIMIT } from "../api/suggest.ts";
import { CATEGORY_MAX, cleanCategory, sendSuggestion } from "../src/services/suggestions.ts";

const network = vi.fn<typeof fetch>();

beforeEach(() => {
  network.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", network);
});

const sentBody = () => JSON.parse(String(network.mock.calls[0]![1]!.body)) as Record<string, unknown>;

describe("serviço de sugestões", () => {
  beforeEach(() => vi.stubEnv("VITE_SUGGESTIONS_ENDPOINT", "/api/suggest"));

  it("envia a categoria limpa com o horário", async () => {
    await expect(sendSuggestion("  Melhor   meme ")).resolves.toBe("sent");
    expect(network.mock.calls[0]![0]).toBe("/api/suggest");
    expect(network.mock.calls[0]![1]!.method).toBe("POST");
    expect(sentBody().category).toBe("Melhor meme");
    expect(Number.isNaN(Date.parse(String(sentBody().sentAt)))).toBe(false);
  });

  it("não chama a rede com texto vazio", async () => {
    await expect(sendSuggestion("   ")).resolves.toBe("empty");
    expect(network).not.toHaveBeenCalled();
  });

  it("devolve falha em erro do servidor ou da rede", async () => {
    network.mockResolvedValueOnce(new Response("", { status: 500 }));
    await expect(sendSuggestion("Meme")).resolves.toBe("failed");
    network.mockRejectedValueOnce(new TypeError("rede"));
    await expect(sendSuggestion("Meme")).resolves.toBe("failed");
  });

  it("usa o modo local em desenvolvimento sem endpoint", async () => {
    vi.stubEnv("VITE_SUGGESTIONS_ENDPOINT", "");
    await expect(sendSuggestion("Meme")).resolves.toBe("local");
    expect(network).not.toHaveBeenCalled();
  });

  it("usa o endpoint padrão em produção", async () => {
    vi.stubEnv("VITE_SUGGESTIONS_ENDPOINT", "");
    vi.stubEnv("DEV", false);
    await expect(sendSuggestion("Meme")).resolves.toBe("sent");
    expect(network.mock.calls[0]![0]).toBe("/api/suggest");
  });

  it("compartilha o mesmo limite com a função", () => {
    expect(CATEGORY_MAX).toBe(CATEGORY_LIMIT);
    expect(cleanCategory("x".repeat(500))).toHaveLength(CATEGORY_LIMIT);
  });
});

async function call(method: string, body?: unknown) {
  const result = { status: 0, body: undefined as unknown, headers: {} as Record<string, string> };
  const response = {
    setHeader: (name: string, value: string) => (result.headers[name] = value),
    status(code: number) {
      result.status = code;
      return response;
    },
    json: (value: unknown) => (result.body = value),
  };
  await handler({ method, body }, response);
  return result;
}

describe("função de envio", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "chave-secreta");
    vi.stubEnv("SUGGESTIONS_TO_EMAIL", "destino@example.com");
    vi.stubEnv("SUGGESTIONS_FROM_EMAIL", "");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("entrega o e-mail com assunto, categoria e horário de Brasília", async () => {
    const result = await call("POST", { category: " Melhor\nmeme ", sentAt: "2026-12-25T17:35:00.000Z" });
    expect(result.status).toBe(200);
    expect(network.mock.calls[0]![0]).toBe("https://api.resend.com/emails");
    expect(network.mock.calls[0]![1]!.headers).toMatchObject({ Authorization: "Bearer chave-secreta" });
    expect(sentBody()).toMatchObject({
      from: "MAMAwards 2026 <onboarding@resend.dev>",
      to: ["destino@example.com"],
      subject: "Nova sugestão de categoria — MAMAwards 2026",
    });
    expect(sentBody().text).toContain("Categoria: Melhor meme\n");
    expect(sentBody().text).toContain("14:35");
  });

  it("aceita só POST", async () => {
    const result = await call("GET");
    expect(result.status).toBe(405);
    expect(result.headers.Allow).toBe("POST");
  });

  it("recusa corpo inválido, vazio ou longo demais", async () => {
    for (const body of [undefined, "{", { category: 3 }, { category: " \n " }, { category: "x".repeat(121) }]) {
      expect((await call("POST", body)).status).toBe(400);
    }
    expect(network).not.toHaveBeenCalled();
  });

  it("responde 500 sem revelar o que falta", async () => {
    vi.stubEnv("SUGGESTIONS_TO_EMAIL", "");
    const result = await call("POST", { category: "Meme" });
    expect(result.status).toBe(500);
    expect(JSON.stringify(result.body)).not.toMatch(/chave|RESEND|SUGGESTIONS/);
  });

  it("responde 502 quando a entrega falha", async () => {
    network.mockResolvedValueOnce(new Response("detalhe interno", { status: 403 }));
    const refused = await call("POST", { category: "Meme" });
    expect(refused.status).toBe(502);
    expect(JSON.stringify(refused.body)).not.toContain("detalhe");
    network.mockRejectedValueOnce(new TypeError("rede"));
    expect((await call("POST", { category: "Meme" })).status).toBe(502);
  });
});
