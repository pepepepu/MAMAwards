import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { QUESTIONS, isOpen } from "../src/core/ballot.ts";
import { STORAGE_KEY, loadBallot } from "../src/services/votes.ts";

const network = vi.fn<typeof fetch>();
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => fireEvent.click(button(name));
const title = () => screen.getByRole("heading").textContent;
const path = () => window.location.pathname;
const wait = (time = 400) => act(() => vi.advanceTimersByTimeAsync(time));

function open(at: string, answered = 0, email = "ana@example.com", sent = false) {
  const votes = QUESTIONS.map((_, index) => (index < answered ? "Tony" : null));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ email, votes, sent, edition: 2 }));
  window.history.replaceState(null, "", at);
  return render(<App />);
}

async function vote(name: string) {
  await wait();
  press(name);
  await wait();
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.stubEnv("VITE_VOTES_ENDPOINT", "/api/vote");
  network.mockReset().mockImplementation(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", network);
});

describe("e-mail", () => {
  it("barra a votação até receber um e-mail válido", () => {
    open("/votacao/3", 5, "");
    expect(path()).toBe("/email");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "ana@" } });
    press("Continuar");
    expect(screen.getByText("Escreva um e-mail válido para votar.")).toBeTruthy();
    expect(path()).toBe("/email");
  });
});

describe("votação", () => {
  it("vai da abertura ao envio com um voto por categoria", async () => {
    render(<App />);
    press("Começar");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: " Ana@Example.com " } });
    press("Continuar");
    for (const [index, question] of QUESTIONS.entries()) {
      expect(title()).toBe(question);
      expect(path()).toBe(`/votacao/${index + 1}`);
      if (isOpen(index)) {
        press("Continuar");
        expect(screen.getByText("Escreva uma resposta para continuar.")).toBeTruthy();
        fireEvent.change(screen.getByRole("textbox"), { target: { value: ` Ideia  ${index} ` } });
        press("Continuar");
      } else await vote(index % 2 ? "Davi" : "PP");
    }
    expect(path()).toBe("/revisao");
    press("Enviar votos");
    press("Enviar votos");
    await wait();
    expect(network).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(network.mock.calls[0]![1]!.body))).toEqual({
      email: "ana@example.com",
      votes: QUESTIONS.map((_, index) => (isOpen(index) ? `Ideia ${index}` : index % 2 ? "Davi" : "PP")),
    });
    expect(title()).toBe("Votos enviados");
    expect(path()).toBe("/enviado");
    expect(loadBallot().sent).toBe(true);
  });

  it("ignora toque repetido na troca de categoria", async () => {
    open("/votacao/1");
    await wait();
    press("Tony");
    press("Ryan");
    await wait(270);
    expect(path()).toBe("/votacao/2");
    press("Ryan");
    await wait(300);
    expect(loadBallot().votes.slice(0, 2)).toEqual(["Tony", null]);
  });

  it("volta, mostra o voto anterior e deixa mudar", async () => {
    open("/votacao/3", 2);
    press("Voltar");
    expect(path()).toBe("/votacao/2");
    expect(button("Tony").getAttribute("aria-pressed")).toBe("true");
    await vote("George");
    expect(loadBallot().votes[1]).toBe("George");
    expect(path()).toBe("/votacao/3");
  });

  it("muda um voto pela revisão e volta para ela", async () => {
    open("/revisao", 19);
    fireEvent.click(screen.getByRole("button", { name: /Melhor ficante/ }));
    expect(path()).toBe("/votacao/7");
    await vote("Ryan");
    expect(path()).toBe("/revisao");
    expect(loadBallot().votes[6]).toBe("Ryan");
  });
});

describe("envio", () => {
  it("mantém os votos quando falha e permite tentar de novo", async () => {
    network.mockRejectedValueOnce(new TypeError("rede"));
    open("/revisao", 19);
    press("Enviar votos");
    await wait();
    expect(screen.getByText(/Não foi possível enviar/)).toBeTruthy();
    expect(loadBallot().sent).toBe(false);
    press("Enviar votos");
    await wait();
    expect(path()).toBe("/enviado");
  });

  it("não reabre depois de enviado, nem pelo voltar do navegador", () => {
    open("/email", 19, "ana@example.com", true);
    expect(path()).toBe("/enviado");
    window.history.pushState(null, "", "/votacao/1");
    fireEvent.popState(window);
    expect(path()).toBe("/enviado");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("não envia de novo se outra aba já enviou", async () => {
    open("/revisao", 19);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...loadBallot(), sent: true }));
    press("Enviar votos");
    await wait();
    expect(network).not.toHaveBeenCalled();
    expect(path()).toBe("/enviado");
  });
});

describe("encerramento", () => {
  it("fecha a votação às 13h50 e abre a palavra-passe às 13h55 sem recarregar", async () => {
    vi.stubEnv("VITE_PHASE", "");
    vi.setSystemTime(Date.parse("2026-12-31T13:49:58-03:00"));
    open("/votacao/3", 2);
    expect(path()).toBe("/votacao/3");
    await wait(3000);
    expect(title()).toBe("Votação encerrada");
    expect(path()).toBe("/encerrada");
    vi.setSystemTime(Date.parse("2026-12-31T13:55:00-03:00"));
    await wait(1000);
    expect(title()).toBe("Qual é a palavra-passe?");
  });
});
