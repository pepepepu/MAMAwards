export const QUESTIONS = [
  "Quem sempre chega atrasado no rolê?",
  "Quem sempre chega cedo?",
  "Quem é o mais anjinho? 👼",
  "Quem é a mais capaz de fazer cruising?",
  "Quem é a mais capaz de sobreviver a um filme de terror?",
  "Quem seria a primeira a morrer em um filme de terror?",
  "Melhor ficante",
  "Pessoa mais fofa / mais fofinha kawaii uwu",
  "Mais mpoxx",
  "Briga do ano",
  "Melhor cantora desconhecida",
  "Maior fandom do grupo",
  "Melhor ideia que não foi concretizada",
  "Quem é a mais capaz de ficar em um pseudo relacionamento por 2 anos?",
  "O mais eliete de Sergipe do grupo em 2026",
  "Pessoa mais inteligente",
  "Pessoa mais obcecada do grupo",
  "Militante do grupo",
  "Pessoa mais briguenta do grupo",
] as const;

export const OPTIONS = ["George", "PP", "Pedro Lopes", "Tony", "Ryan", "Davi"] as const;

export type Option = (typeof OPTIONS)[number];

export const EMAIL_MAX = 254;
export const ANSWER_MAX = 120;

const OPEN_QUESTIONS: readonly string[] = [
  "Briga do ano",
  "Melhor cantora desconhecida",
  "Maior fandom do grupo",
  "Melhor ideia que não foi concretizada",
];

export function isOpen(index: number): boolean {
  return OPEN_QUESTIONS.includes(QUESTIONS[index] ?? "");
}

export function cleanAnswer(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readAnswer(index: number, value: unknown): string | null {
  const answer = cleanAnswer(value);
  if (isOpen(index)) return answer !== "" && answer.length <= ANSWER_MAX ? answer : null;
  return OPTIONS.find((option) => option.toLowerCase() === answer.toLowerCase()) ?? null;
}

export function cleanEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isEmail(value: string): boolean {
  return value.length <= EMAIL_MAX && /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\.]+(\.[^\s@<>,;:"()[\]\\.]+)+$/.test(value);
}
