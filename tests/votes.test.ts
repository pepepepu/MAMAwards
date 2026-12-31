import { beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../api/vote.ts";
import { QUESTIONS } from "../src/core/ballot.ts";
import { STORAGE_KEY, emptyBallot, loadBallot, saveBallot, sendBallot, type Ballot } from "../src/services/votes.ts";

const network = vi.fn<typeof fetch>();
const complete: Ballot = { email: "ana@example.com", votes: QUESTIONS.map(() => "Tony"), sent: false };

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2026-12-31T13:49:59-03:00") });
  network.mockReset().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", network);
});

const sentBody = () => JSON.parse(String(network.mock.calls[0]![1]!.body)) as Record<string, unknown>;

describe("votos guardados", () => {
  it("descarta dados estragados", () => {
    window.localStorage.setItem(STORAGE_KEY, "{");
    expect(loadBallot()).toEqual(emptyBallot());
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ email: "x", votes: ["Tony", "Outra"], sent: "sim" }));
    expect(loadBallot()).toEqual({ ...emptyBallot(), votes: QUESTIONS.map((_, index) => (index ? null : "Tony")) });
  });
});

describe("rascunho antigo", () => {
  const stored = (extra: object) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...complete, ...extra }));

  it("pede de novo as categorias que viraram abertas", () => {
    stored({});
    expect(loadBallot().votes.flatMap((vote, index) => (vote ? [] : [index + 1]))).toEqual([10, 11, 12, 13]);
    saveBallot({ ...complete, votes: complete.votes.map((vote, index) => (index === 9 ? "A do bar" : vote)) });
    expect(loadBallot().votes[9]).toBe("A do bar");
    expect(loadBallot().votes).not.toContain(null);
  });

  it("mantém bloqueado quem já enviou", () => {
    stored({ sent: true });
    expect(loadBallot().sent).toBe(true);
  });
});

describe("serviço de votos", () => {
  it("envia e-mail e votos para o endpoint padrão em produção", async () => {
    vi.stubEnv("VITE_VOTES_ENDPOINT", "");
    vi.stubEnv("DEV", false);
    await expect(sendBallot(complete)).resolves.toBe("sent");
    expect(network.mock.calls[0]![0]).toBe("/api/vote");
    expect(sentBody()).toEqual({ email: complete.email, votes: complete.votes });
  });

  it("usa o modo local em desenvolvimento sem endpoint", async () => {
    vi.stubEnv("VITE_VOTES_ENDPOINT", "");
    await expect(sendBallot(complete)).resolves.toBe("local");
    expect(network).not.toHaveBeenCalled();
  });

  it("devolve falha em erro do servidor ou da rede", async () => {
    vi.stubEnv("VITE_VOTES_ENDPOINT", "/api/vote");
    network.mockResolvedValueOnce(new Response("", { status: 500 }));
    await expect(sendBallot(complete)).resolves.toBe("failed");
    network.mockRejectedValueOnce(new TypeError("rede"));
    await expect(sendBallot(complete)).resolves.toBe("failed");
    network.mockResolvedValueOnce(new Response("", { status: 403 }));
    await expect(sendBallot(complete)).resolves.toBe("closed");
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

  it("entrega o e-mail da pessoa e cada pergunta com a resposta", async () => {
    const votes = complete.votes.map((vote, index) => (index === 1 ? "Pedro Lopes" : vote));
    expect((await call("POST", { email: " Ana@Example.com ", votes })).status).toBe(200);
    expect(network.mock.calls[0]![0]).toBe("https://api.resend.com/emails");
    expect(sentBody()).toMatchObject({
      to: ["destino@example.com"],
      subject: "Votos de ana@example.com — MAMAwards 2026",
    });
    const text = String(sentBody().text);
    expect(text).toMatch(/^E-mail: ana@example\.com\n/);
    expect(text).toContain("1. Quem sempre chega atrasado no rolê?\nTony\n\n2. Quem sempre chega cedo?\nPedro Lopes\n\n");
    expect(text).toMatch(/19\. Pessoa mais briguenta do grupo\nTony$/);
  });

  it("recusa votos a partir das 13h50", async () => {
    vi.setSystemTime(Date.parse("2026-12-31T13:50:00-03:00"));
    expect((await call("POST", complete)).status).toBe(403);
    expect(network).not.toHaveBeenCalled();
  });

  it("aceita só POST", async () => {
    const result = await call("GET");
    expect(result.status).toBe(405);
    expect(result.headers.Allow).toBe("POST");
  });

  it("recusa e-mail inválido, votos faltando ou opção desconhecida", async () => {
    const { email, votes } = complete;
    for (const body of [
      undefined,
      "{",
      { votes },
      { email: "ana", votes },
      { email: "ana@example.com\nBcc: x@example.com", votes },
      { email },
      { email, votes: votes.slice(1) },
      { email, votes: [...votes.slice(1), "Outra"] },
      { email, votes: [...votes.slice(1), null] },
    ]) {
      expect((await call("POST", body)).status).toBe(400);
    }
    expect(network).not.toHaveBeenCalled();
  });

  it("responde 500 sem revelar o que falta", async () => {
    vi.stubEnv("SUGGESTIONS_TO_EMAIL", "");
    const result = await call("POST", complete);
    expect(result.status).toBe(500);
    expect(JSON.stringify(result.body)).not.toMatch(/chave|RESEND|SUGGESTIONS/);
  });

  it("responde 502 quando a entrega falha", async () => {
    network.mockResolvedValueOnce(new Response("detalhe interno", { status: 403 }));
    const refused = await call("POST", complete);
    expect(refused.status).toBe(502);
    expect(JSON.stringify(refused.body)).not.toContain("detalhe");
    network.mockRejectedValueOnce(new TypeError("rede"));
    expect((await call("POST", complete)).status).toBe(502);
  });
});
