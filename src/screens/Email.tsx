import { useRef, useState, type FormEvent } from "react";
import { EMAIL_MAX, cleanEmail, isEmail } from "../core/ballot.ts";
import { Action } from "../ui/Action.tsx";

interface EmailProps {
  email: string;
  onIdentify: (email: string) => void;
}

export function Email({ email, onIdentify }: EmailProps) {
  const [invalid, setInvalid] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = cleanEmail(field.current?.value);
    if (isEmail(value)) {
      onIdentify(value);
      return;
    }
    setInvalid(true);
    field.current?.focus({ preventScroll: true });
  };

  return (
    <form className="step" noValidate onSubmit={submit}>
      <div className="plate">
        <h1 id="pergunta" className="question" tabIndex={-1} data-step-title>
          Qual é o seu e-mail?
        </h1>
      </div>
      <div className="field plate">
        <input
          ref={field}
          className="line"
          type="email"
          name="email"
          aria-labelledby="pergunta"
          aria-describedby="aviso"
          aria-invalid={invalid || undefined}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={EMAIL_MAX}
          placeholder="nome@email.com"
          defaultValue={email}
          onInput={() => setInvalid(false)}
        />
      </div>
      <div className="actions plate">
        <Action submit>Continuar</Action>
      </div>
      <div className="footnote plate">
        <p id="aviso" className={invalid ? "notice notice-alert" : "notice"} role="status" aria-live="polite">
          {invalid ? "Escreva um e-mail válido para votar." : "Seu e-mail vai junto com os votos."}
        </p>
      </div>
    </form>
  );
}
