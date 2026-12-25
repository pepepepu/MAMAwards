import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { EVENT_AT } from "../src/core/event.ts";
import { Countdown } from "../src/screens/Countdown.tsx";
import { setMedia } from "./support.ts";

const network = vi.fn<typeof fetch>();
const button = (name: string) => screen.getByRole("button", { name });
const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Qual categoria você gostaria?" });
const categories = () =>
  network.mock.calls.map(([, init]) => (JSON.parse(String(init!.body)) as { category: string }).category);

beforeEach(() => {
  vi.stubEnv("VITE_SUGGESTIONS_ENDPOINT", "/api/suggest");
  network.mockReset().mockImplementation(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", network);
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-25T14:00:00-03:00"));
});

async function openSuggestions() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("Começar"));
  return user;
}

describe("abertura", () => {
  it("mostra só a marca e o botão Começar", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "MAMAwards 2026" })).toBeTruthy();
    expect(screen.getAllByRole("button")).toEqual([button("Começar")]);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("carimba Começar com o fundo rente dentro do alvo de toque", () => {
    render(<App />);
    const stamp = button("Começar");
    expect(stamp.classList.contains("action-stamp")).toBe(true);
    expect(stamp.querySelector(".action-word")!.textContent).toBe("Começar");
  });

  it("imprime sem filtros SVG", () => {
    const { container } = render(<App />);
    expect(container.querySelector("filter")).toBeNull();
  });
});

describe("sugestões", () => {
  it("abre sem cabeçalho e com a mensagem no fim do formulário", async () => {
    await openSuggestions();
    expect(document.querySelector("header")).toBeNull();
    expect(screen.queryByRole("img", { name: "MAMAwards 2026" })).toBeNull();
    const form = document.querySelector("form")!;
    expect(form.lastElementChild!.classList.contains("footnote")).toBe(true);
    expect(form.lastElementChild!.firstElementChild).toBe(screen.getByRole("status"));
  });

  it("recolhe o teclado do celular para mostrar a confirmação", async () => {
    const user = await openSuggestions();
    await user.type(field(), "Melhor meme{Enter}");
    await screen.findByText("Categoria enviada — mande outra ou finalize");
    expect(document.activeElement).not.toBe(field());
  });

  it("envia várias categorias e finaliza com o campo vazio", async () => {
    const user = await openSuggestions();
    await user.type(field(), "Melhor meme");
    await user.click(button("Enviar"));
    expect(await screen.findByText("Categoria enviada — mande outra ou finalize")).toBeTruthy();
    expect(field().value).toBe("");
    await user.type(field(), "Pior look{Enter}");
    await screen.findByText("Categoria enviada — mande outra ou finalize");
    expect(screen.queryByText(/nesta sessão/)).toBeNull();
    expect(screen.getByRole("status").getAttribute("aria-live")).toBe("polite");
    await user.click(button("Finalizar"));
    expect(screen.getByRole("timer")).toBeTruthy();
    expect(categories()).toEqual(["Melhor meme", "Pior look"]);
  });

  it("envia o texto pendente antes de finalizar", async () => {
    const user = await openSuggestions();
    await user.type(field(), "Última ideia");
    await user.click(button("Finalizar"));
    expect(await screen.findByRole("timer")).toBeTruthy();
    expect(categories()).toEqual(["Última ideia"]);
  });

  it("bloqueia envio vazio", async () => {
    setMedia({ pointer: true });
    const user = await openSuggestions();
    await user.click(button("Enviar"));
    expect(screen.getByText("Escreva uma categoria para enviar.")).toBeTruthy();
    expect(document.activeElement).toBe(field());
    expect(network).not.toHaveBeenCalled();
  });

  it("não duplica durante o envio e respeita Finalizar em espera", async () => {
    let release: (response: Response) => void = () => undefined;
    network.mockImplementationOnce(() => new Promise((resolve) => (release = resolve)));
    const user = await openSuggestions();
    await user.type(field(), "Melhor meme");
    await user.dblClick(button("Enviar"));
    await user.click(button("Finalizar"));
    expect(network).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("timer")).toBeNull();
    await act(async () => release(new Response("{}", { status: 200 })));
    expect(await screen.findByRole("timer")).toBeTruthy();
    expect(network).toHaveBeenCalledTimes(1);
  });

  it("preserva o texto quando falha e permite tentar de novo", async () => {
    network.mockRejectedValueOnce(new TypeError("rede"));
    const user = await openSuggestions();
    await user.type(field(), "Melhor meme");
    await user.click(button("Finalizar"));
    expect(await screen.findByText(/Não foi possível enviar/)).toBeTruthy();
    expect(field().value).toBe("Melhor meme");
    await user.click(button("Enviar"));
    expect(await screen.findByText("Categoria enviada — mande outra ou finalize")).toBeTruthy();
    expect(field().value).toBe("");
    expect(screen.queryByRole("timer")).toBeNull();
  });
});

describe("cronômetro", () => {
  const clock = () => screen.getByRole("timer").textContent;

  it("mostra só DD:HH:MM:SS, sem cabeçalho, data ou rótulos", async () => {
    const user = await openSuggestions();
    await user.click(button("Finalizar"));
    expect(clock()).toBe("01:05:00:00");
    expect(document.querySelector("header")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("main")!.textContent).toBe("Contagem regressiva01:05:00:00");
  });

  it("corre até Começou e encerra o intervalo", () => {
    vi.mocked(Date.now).mockRestore();
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse(EVENT_AT) - 2000);
    render(<Countdown />);
    expect(clock()).toBe("00:00:00:02");
    act(() => vi.advanceTimersByTime(1000));
    expect(clock()).toBe("00:00:00:01");
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("Começou")).toBeTruthy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("limpa o intervalo ao sair", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Countdown />);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("transição", () => {
  it("passa a emenda do filme e limpa tudo ao terminar", async () => {
    setMedia({ reduced: false });
    render(<App />);
    const stage = document.querySelector<HTMLElement>("main")!;
    fireEvent.click(button("Começar"));
    expect(document.querySelectorAll(".ghost")).toHaveLength(1);
    expect(document.querySelectorAll(".splice")).toHaveLength(1);
    expect(stage.style.transform).toContain("translate3d");
    expect(stage.style.filter).toBe("");
    vi.mocked(Date.now).mockRestore();
    await waitFor(() => expect(document.querySelector(".splice")).toBeNull(), { timeout: 3000 });
    expect(document.querySelector(".ghost")).toBeNull();
    expect([stage.style.willChange, stage.style.transform]).toEqual(["", ""]);
  });

  it("troca de tela sem animação com movimento reduzido", async () => {
    await openSuggestions();
    expect(document.querySelector(".ghost")).toBeNull();
    expect(document.querySelector("main")!.getAttribute("style")).toBeNull();
  });
});
