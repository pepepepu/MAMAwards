import { act, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../api/unlock.ts";
import { App } from "../src/App.tsx";
import { OPTIONS, QUESTIONS } from "../src/core/ballot.ts";
import { parseResults, type Results } from "../src/core/results.ts";

const MODEL = readFileSync("votos.modelo.json", "utf8");

const answers = (option: string) => Object.fromEntries(QUESTIONS.map((_, index) => [index + 1, option]));
const file = (...options: string[]) =>
  JSON.stringify({ votos: options.map((option, index) => ({ email: `p${index}@x.com`, respostas: answers(option) })) });

function read(source: string): Results {
  const parsed = parseResults(source);
  if ("error" in parsed) throw new Error(parsed.error);
  return parsed.results;
}

const failure = (source: string) => {
  const parsed = parseResults(source);
  return "error" in parsed ? parsed.error : "";
};

describe("arquivo de votos", () => {
  it("aceita o modelo entregue, com as categorias e opções atuais", () => {
    const model = JSON.parse(MODEL) as { categorias: Record<string, string>; opcoes: string[] };
    expect(Object.values(model.categorias)).toEqual([...QUESTIONS]);
    expect(model.opcoes).toEqual([...OPTIONS]);
    expect(read(MODEL).ballots).toBe(2);
    expect(read(MODEL).winners[9]).toEqual({ answers: ["Briga de exemplo"], votes: 2 });
  });

  it("guarda só quem teve mais votos, com empate", () => {
    const { winners } = read(file("Tony", " tony ", "Pedro Lopes"));
    expect(winners[0]).toEqual({ answers: ["Tony"], votes: 2 });
    expect(read(file("Tony", "PP")).winners[5]).toEqual({ answers: ["Tony", "PP"], votes: 1 });
  });

  it("junta respostas escritas que só mudam em acento, maiúscula ou ponto final", () => {
    const { winners } = read(file("PP", "PP", "PP").replace(/"10":"PP"/, '"10":"A do Pão"').replace(/"10":"PP"/, '"10":"a do pao."'));
    expect(winners[9]).toEqual({ answers: ["A do Pão"], votes: 2 });
  });

  it("explica o que está errado", () => {
    expect(failure("{")).toMatch(/JSON válido/);
    expect(failure("[]")).toMatch(/votos/);
    expect(failure('{"votos":[]}')).toMatch(/votos/);
    expect(failure('{"votos":[null]}')).toBe("Voto 1: falta o e-mail.");
    expect(failure(file("Tony", "Outra"))).toBe("Voto 2: resposta inválida na categoria 1.");
    const twice = { email: "a@x.com", respostas: answers("PP") };
    expect(failure(JSON.stringify({ votos: [twice, { ...twice, email: "A@x.com" }] }))).toBe(
      "Voto 2: mesmo e-mail do voto 1.",
    );
    const missing = { email: "a@x.com", respostas: { ...answers("PP"), 7: undefined } };
    expect(failure(JSON.stringify({ votos: [missing] }))).toBe("Voto 1: resposta inválida na categoria 7.");
  });
});

describe("palavra-passe", () => {
  const call = (body: unknown, method = "POST") => {
    let status = 0;
    const response = {
      setHeader: () => undefined,
      status(code: number) {
        status = code;
        return response;
      },
      json: () => undefined,
    };
    handler({ method, body }, response);
    return status;
  };

  beforeEach(() => {
    vi.stubEnv("RESULTS_PASSPHRASE", "teste de ensaio");
    vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2026-12-31T13:55:00-03:00") });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("abre só com a palavra certa", () => {
    expect(call({ passphrase: " teste de ensaio " })).toBe(200);
    for (const body of [undefined, "{", null, {}, { passphrase: 3 }, { passphrase: "outra" }]) {
      expect(call(body)).toBe(401);
    }
    expect(call({}, "GET")).toBe(405);
  });

  it("não abre antes das 13h55, nem com a palavra certa", () => {
    vi.setSystemTime(Date.parse("2026-12-31T13:54:59-03:00"));
    expect(call({ passphrase: "teste de ensaio" })).toBe(403);
  });

  it("não abre sem palavra configurada", () => {
    vi.stubEnv("RESULTS_PASSPHRASE", " ");
    expect(call({ passphrase: "" })).toBe(500);
  });
});

describe("apresentação", () => {
  const network = vi.fn<typeof fetch>();
  const button = (name: string) => screen.getByRole("button", { name });
  const title = () => screen.getByRole("heading").textContent;
  const wait = (time = 400) => act(() => vi.advanceTimersByTimeAsync(time));

  beforeEach(() => {
    vi.useFakeTimers();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.stubEnv("VITE_PHASE", "results");
    vi.stubEnv("VITE_VOTES_ENDPOINT", "/api/vote");
    vi.stubGlobal("fetch", network.mockReset().mockResolvedValue(new Response("{}", { status: 200 })));
  });

  async function enter() {
    fireEvent.change(screen.getByLabelText("Qual é a palavra-passe?"), { target: { value: "teste" } });
    fireEvent.click(button("Entrar"));
    await wait();
  }

  async function upload(source: string) {
    const target = { files: [new File([source], "votos.json")] };
    fireEvent.change(screen.getByLabelText("Arquivo JSON com os votos"), { target });
    await wait();
  }

  it("recusa a palavra errada", async () => {
    network.mockResolvedValueOnce(new Response("", { status: 401 }));
    render(<App />);
    await enter();
    expect(screen.getByText("Palavra-passe incorreta.")).toBeTruthy();
    expect(window.location.pathname).toBe("/resultados");
  });

  it("vai da palavra-passe à última resposta e resiste a recarregar", async () => {
    const { unmount } = render(<App />);
    await enter();
    await upload("{");
    expect(screen.getByText("O arquivo não é um JSON válido.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Começar" })).toBeNull();
    await upload(file("Tony", "Tony", "Davi"));
    expect(screen.getByText("3 pessoas votaram")).toBeTruthy();
    fireEvent.click(button("Começar"));
    for (const [index, question] of QUESTIONS.entries()) {
      expect(title()).toBe(question);
      expect(document.body.textContent).not.toContain("Tony");
      await wait();
      fireEvent.click(button("Revelar"));
      expect(title()).toBe("Tony");
      expect(screen.getByText(/^2 votos · 66,7\s?%$/)).toBeTruthy();
      expect(document.body.textContent).not.toContain("Davi");
      await wait();
      if (index < QUESTIONS.length - 1) fireEvent.keyDown(window, { key: "ArrowRight" });
    }
    expect(window.location.pathname).toBe("/resultados/19/resposta");
    expect(screen.queryByRole("button", { name: "Próxima" })).toBeNull();
    unmount();
    render(<App />);
    expect(title()).toBe("Tony");
    expect(window.sessionStorage.getItem("mamawards-2026-resultados")).not.toContain("@");
  });
});
