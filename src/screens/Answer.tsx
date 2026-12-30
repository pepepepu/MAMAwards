import { useRef, useState, type FormEvent } from "react";
import { ANSWER_MAX, QUESTIONS, cleanAnswer } from "../core/ballot.ts";
import { Action } from "../ui/Action.tsx";

interface AnswerProps {
  index: number;
  vote: string | null;
  back: string;
  onPick: (answer: string) => string;
  onGo: (path: string) => void;
}

export function Answer({ index, vote, back, onPick, onGo }: AnswerProps) {
  const [empty, setEmpty] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const answer = cleanAnswer(field.current?.value);
    if (answer !== "") {
      onGo(onPick(answer));
      return;
    }
    setEmpty(true);
    field.current?.focus({ preventScroll: true });
  };

  return (
    <form className="step" noValidate onSubmit={submit}>
      <div className="plate">
        <h1 id="pergunta" className="question question-long" tabIndex={-1} data-step-title>
          {QUESTIONS[index]}
        </h1>
      </div>
      <div className="field plate">
        <input
          ref={field}
          className="line"
          type="text"
          name="answer"
          aria-labelledby="pergunta"
          aria-describedby="aviso"
          aria-invalid={empty || undefined}
          autoComplete="off"
          enterKeyHint="next"
          maxLength={ANSWER_MAX}
          placeholder="Escreva sua resposta"
          defaultValue={vote ?? ""}
          onInput={() => setEmpty(false)}
        />
      </div>
      <div className="actions plate">
        <Action onPress={() => onGo(back)}>Voltar</Action>
        <Action submit>Continuar</Action>
      </div>
      <div className="footnote plate">
        <p id="aviso" className={empty ? "notice notice-alert" : "notice"} role="status" aria-live="polite">
          {empty ? "Escreva uma resposta para continuar." : `${index + 1} de ${QUESTIONS.length}`}
        </p>
      </div>
    </form>
  );
}
