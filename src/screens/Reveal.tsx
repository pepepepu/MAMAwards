import { useEffect } from "react";
import { QUESTIONS, isOpen } from "../core/ballot.ts";
import type { Results } from "../core/results.ts";
import { PATHS, REVEAL_STEPS, revealPath } from "../core/route.ts";
import { Action } from "../ui/Action.tsx";
import { useSettled } from "../ui/useSettled.ts";

interface RevealProps {
  step: number;
  results: Results;
  onGo: (path: string) => void;
}

const NAMES = new Intl.ListFormat("pt-BR", { type: "conjunction" });
const SHARE = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const NEXT_KEYS = ["ArrowRight", "PageDown"];
const BACK_KEYS = ["ArrowLeft", "PageUp"];

export function Reveal({ step, results, onGo }: RevealProps) {
  const ready = useSettled();
  const question = Math.floor(step / 2);
  const answering = step % 2 === 1;
  const last = step === REVEAL_STEPS - 1;
  const back = step === 0 ? PATHS.upload : revealPath(step - 1);
  const next = last ? null : revealPath(step + 1);
  const { answers, votes } = results.winners[question]!;
  const tied = answers.length > 1;
  const listed = tied && isOpen(question);
  const names = answers.map((answer) => (isOpen(question) ? answer : answer.replace(" ", "\u00a0")));
  const title = listed ? `Empate entre ${answers.length}` : NAMES.format(names);
  const count = `${votes} ${votes === 1 ? "voto" : "votos"}${tied ? " cada" : ""}`;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const path = NEXT_KEYS.includes(event.key) ? next : BACK_KEYS.includes(event.key) ? back : null;
      if (path === null || event.repeat || !ready.current) return;
      event.preventDefault();
      onGo(path);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, next, onGo, ready]);

  const press = (path: string) => {
    if (ready.current) onGo(path);
  };

  return (
    <section className="step">
      {answering && (
        <p className="asked plate">
          {QUESTIONS[question]}
          {tied && !listed && " · Empate"}
        </p>
      )}
      <div className="plate">
        <h1
          className={answering && title.length <= 24 ? "question" : "question question-long"}
          tabIndex={-1}
          data-step-title
        >
          {answering ? title : QUESTIONS[question]}
        </h1>
      </div>
      {answering && listed && (
        <ul className="answers" tabIndex={0} aria-label="Respostas empatadas">
          {answers.map((answer) => (
            <li key={answer}>{answer}</li>
          ))}
        </ul>
      )}
      {answering && (
        <p className="score plate">
          {count} · {SHARE.format(votes / results.ballots)}
        </p>
      )}
      <div className="actions plate">
        <Action onPress={() => press(back)}>Voltar</Action>
        {next && (
          <Action stamp onPress={() => press(next)}>
            {answering ? "Próxima" : "Revelar"}
          </Action>
        )}
      </div>
      <div className="footnote plate">
        <p className="notice">
          {question + 1} de {QUESTIONS.length}
        </p>
      </div>
    </section>
  );
}
