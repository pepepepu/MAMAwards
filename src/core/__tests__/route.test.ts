import { describe, expect, it } from "vitest";
import { OPTIONS, QUESTIONS, isEmail, isOpen, readAnswer } from "../ballot.ts";
import { REVEAL_STEPS, pathAfter, resolvePath, revealPath, revealStep, type Progress } from "../route.ts";
import { phaseAt } from "../schedule.ts";

const progress = (answered: number, email = "ana@example.com", sent = false) => ({
  email,
  sent,
  votes: QUESTIONS.map((_, index) => (index < answered ? "Tony" : null)),
});

const locked = { unlocked: false, ready: false };
const vote = (path: string, state: Progress) => resolvePath(path, "voting", state, locked);

describe("cédula", () => {
  it("tem 19 categorias e 6 opções", () => {
    expect(new Set(QUESTIONS).size).toBe(19);
    expect(OPTIONS).toEqual(["George", "PP", "Pedro Lopes", "Tony", "Ryan", "Davi"]);
  });

  it("tem resposta escrita só nas categorias 10 a 13", () => {
    expect(QUESTIONS.flatMap((_, index) => (isOpen(index) ? [index + 1] : []))).toEqual([10, 11, 12, 13]);
    expect(readAnswer(0, "tony")).toBe("Tony");
    expect(readAnswer(0, "Outra")).toBeNull();
    expect(readAnswer(9, " A do\nbar ")).toBe("A do bar");
    expect(readAnswer(9, " \n ")).toBeNull();
    expect(readAnswer(9, "x".repeat(121))).toBeNull();
  });

  it("reconhece e-mails", () => {
    for (const email of ["ana@example.com", "a.b+c@sub.example.com.br"]) expect(isEmail(email)).toBe(true);
    for (const email of ["", "ana", "ana@", "ana@example", "a b@example.com", "a@b@example.com", "ana@example..com"]) {
      expect(isEmail(email)).toBe(false);
    }
  });
});

describe("acesso às rotas", () => {
  it("exige e-mail antes de qualquer tela de votação", () => {
    for (const path of ["/votacao/1", "/votacao/19", "/revisao", "/enviado", "/qualquer"]) {
      expect(vote(path, progress(19, ""))).toBe("/email");
    }
    expect(vote("/", progress(0, ""))).toBe("/");
    expect(vote("/email", progress(0, ""))).toBe("/email");
  });

  it("não deixa pular categorias nem revisar antes da hora", () => {
    expect(vote("/votacao/2/", progress(3))).toBe("/votacao/2");
    expect(vote("/votacao/4", progress(3))).toBe("/votacao/4");
    for (const path of ["/votacao/5", "/votacao/0", "/votacao/20", "/revisao", "/enviado"]) {
      expect(vote(path, progress(3))).toBe("/votacao/4");
    }
    expect(vote("/revisao", progress(19))).toBe("/revisao");
  });

  it("prende tudo na confirmação depois do envio", () => {
    for (const path of ["/", "/email", "/votacao/1", "/revisao"]) {
      expect(vote(path, progress(19, "ana@example.com", true))).toBe("/enviado");
    }
  });

  it("segue em ordem e volta para a revisão quando está completa", () => {
    expect(pathAfter(1, progress(5))).toBe("/votacao/3");
    expect(pathAfter(1, progress(19))).toBe("/revisao");
  });
});

describe("fases", () => {
  it("encerra às 13h50 e abre os resultados às 13h55 de 31 de dezembro", () => {
    const at = (time: string) => phaseAt(Date.parse(`2026-12-31T${time}-03:00`));
    expect(at("13:49:59.999")).toBe("voting");
    expect(at("13:50:00")).toBe("closed");
    expect(at("13:54:59.999")).toBe("closed");
    expect(at("13:55:00")).toBe("results");
  });

  it("troca todas as rotas pela fase atual, mesmo para quem já votou", () => {
    for (const path of ["/", "/votacao/3", "/enviado", "/resultados/1/resposta"]) {
      expect(resolvePath(path, "closed", progress(19, "ana@example.com", true), locked)).toBe("/encerrada");
      expect(resolvePath(path, "results", progress(19, "ana@example.com", true), locked)).toBe("/resultados");
    }
  });

  it("não mostra resultados durante a votação", () => {
    const open = { unlocked: true, ready: true };
    expect(resolvePath("/resultados/1/resposta", "voting", progress(0), open)).toBe("/votacao/1");
  });

  it("exige palavra-passe e depois o arquivo", () => {
    const at = (path: string, unlocked: boolean, ready: boolean) =>
      resolvePath(path, "results", progress(0, ""), { unlocked, ready });
    expect(at("/resultados/1/resposta", false, true)).toBe("/resultados");
    expect(at("/resultados/1/resposta", true, false)).toBe("/resultados/arquivo");
    expect(at("/resultados/1/resposta", true, true)).toBe("/resultados/1/resposta");
    expect(at("/resultados/20/pergunta", true, true)).toBe("/resultados/arquivo");
  });

  it("tem duas telas por categoria", () => {
    expect(REVEAL_STEPS).toBe(38);
    expect([0, 1, 37].map(revealPath)).toEqual([
      "/resultados/1/pergunta",
      "/resultados/1/resposta",
      "/resultados/19/resposta",
    ]);
    for (let step = 0; step < REVEAL_STEPS; step += 1) expect(revealStep(revealPath(step))).toBe(step);
  });
});
