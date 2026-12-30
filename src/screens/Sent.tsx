import { isLocal } from "../services/votes.ts";

interface SentProps {
  email: string;
}

export function Sent({ email }: SentProps) {
  return (
    <section className="step">
      <div className="plate">
        <h1 className="question" tabIndex={-1} data-step-title>
          Votos enviados
        </h1>
      </div>
      <div className="footnote plate">
        <p className="notice">{isLocal() ? "Modo local: nenhum e-mail foi enviado" : email}</p>
      </div>
    </section>
  );
}
