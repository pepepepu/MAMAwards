import { QUESTIONS, cleanAnswer, isOpen, readAnswer } from "./ballot.ts";

export interface Winner {
  answers: string[];
  votes: number;
}

export interface Results {
  ballots: number;
  winners: Winner[];
}

export type ParsedResults = { results: Results } | { error: string };

type Tally = Map<string, { answer: string; votes: number }>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function matchKey(answer: string): string {
  const plain = answer.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return plain.replace(/[\s.!]+$/u, "") || plain;
}

function findWinner(tally: Tally): Winner {
  const entries = [...tally.values()];
  const votes = Math.max(...entries.map((entry) => entry.votes));
  return { votes, answers: entries.filter((entry) => entry.votes === votes).map((entry) => entry.answer) };
}

export function parseResults(source: string): ParsedResults {
  let data: unknown;
  try {
    data = JSON.parse(source.replace(/^\uFEFF/, ""));
  } catch {
    return { error: "O arquivo não é um JSON válido." };
  }
  const entries = isRecord(data) ? data.votos : null;
  if (!Array.isArray(entries) || entries.length === 0) return { error: "O arquivo não tem a lista “votos”." };

  const tallies: Tally[] = QUESTIONS.map(() => new Map());
  const seen = new Map<string, number>();
  for (const [index, entry] of (entries as unknown[]).entries()) {
    const place = `Voto ${index + 1}`;
    const email = isRecord(entry) ? cleanAnswer(entry.email).toLowerCase() : "";
    if (!isRecord(entry) || email === "") return { error: `${place}: falta o e-mail.` };
    const earlier = seen.get(email);
    if (earlier !== undefined) return { error: `${place}: mesmo e-mail do voto ${earlier}.` };
    seen.set(email, index + 1);
    const answers = isRecord(entry.respostas) ? entry.respostas : {};
    for (const [question, tally] of tallies.entries()) {
      const answer = readAnswer(question, answers[question + 1]);
      if (answer === null) return { error: `${place}: resposta inválida na categoria ${question + 1}.` };
      const key = isOpen(question) ? matchKey(answer) : answer;
      const counted = tally.get(key);
      if (counted) counted.votes += 1;
      else tally.set(key, { answer, votes: 1 });
    }
  }
  return { results: { ballots: entries.length, winners: tallies.map(findWinner) } };
}

export function isResults(value: unknown): value is Results {
  if (!isRecord(value) || !Array.isArray(value.winners)) return false;
  const { ballots, winners } = value;
  if (typeof ballots !== "number" || ballots < 1 || winners.length !== QUESTIONS.length) return false;
  return winners.every(
    (winner: unknown, question) =>
      isRecord(winner) &&
      typeof winner.votes === "number" &&
      winner.votes >= 1 &&
      winner.votes <= ballots &&
      Array.isArray(winner.answers) &&
      winner.answers.length > 0 &&
      winner.answers.every((answer) => readAnswer(question, answer) === answer),
  );
}
