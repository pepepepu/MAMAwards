import { useEffect, useRef, useState } from "react";
import { OPTIONS, QUESTIONS, type Option } from "../core/ballot.ts";
import { Action } from "../ui/Action.tsx";
import { useSettled } from "../ui/useSettled.ts";

interface QuestionProps {
  index: number;
  vote: string | null;
  back: string;
  forward: string;
  onPick: (option: Option) => string;
  onGo: (path: string) => void;
}

const BEAT = 260;

export function Question({ index, vote, back, forward, onPick, onGo }: QuestionProps) {
  const [answered] = useState(vote !== null);
  const ready = useSettled();
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pick = (option: Option) => {
    if (!ready.current) return;
    ready.current = false;
    const next = onPick(option);
    timer.current = window.setTimeout(() => onGo(next), BEAT);
  };

  return (
    <section className="step">
      <div className="plate">
        <h1 id="pergunta" className="question question-long" tabIndex={-1} data-step-title>
          {QUESTIONS[index]}
        </h1>
      </div>
      <div className="choices plate" role="group" aria-labelledby="pergunta">
        {OPTIONS.map((option) => (
          <Action key={option} pressed={vote === option} onPress={() => pick(option)}>
            {option}
          </Action>
        ))}
      </div>
      <div className="actions actions-quiet plate">
        <Action onPress={() => onGo(back)}>Voltar</Action>
        {answered && <Action onPress={() => onGo(forward)}>Avançar</Action>}
      </div>
      <div className="footnote plate">
        <p className="notice">
          {index + 1} de {QUESTIONS.length}
        </p>
      </div>
    </section>
  );
}
