import { useRef, useState } from "react";
import { QUESTIONS } from "../core/ballot.ts";
import { PATHS, questionPath } from "../core/route.ts";
import { loadBallot, sendBallot, type Ballot } from "../services/votes.ts";
import { Action } from "../ui/Action.tsx";

interface ReviewProps {
  ballot: Ballot;
  onGo: (path: string) => void;
  onSent: () => void;
}

type Notice = "idle" | "sending" | "closed" | "failed";

const MESSAGES: Record<Notice, string> = {
  idle: "Toque em um voto para mudar. Depois de enviar, não dá mais.",
  sending: "Enviando…",
  closed: "A votação encerrou às 13h50. Seus votos não foram enviados.",
  failed: "Não foi possível enviar. Tente de novo.",
};

export function Review({ ballot, onGo, onSent }: ReviewProps) {
  const [notice, setNotice] = useState<Notice>("idle");
  const sending = useRef(false);
  const busy = notice === "sending";

  const edit = (path: string) => {
    if (!sending.current) onGo(path);
  };

  const send = async () => {
    if (sending.current) return;
    if (loadBallot().sent) {
      onSent();
      return;
    }
    sending.current = true;
    setNotice("sending");
    const result = await sendBallot(ballot);
    sending.current = false;
    if (result === "failed" || result === "closed") setNotice(result);
    else onSent();
  };

  return (
    <section className="review">
      <h1 className="review-title plate" tabIndex={-1} data-step-title>
        Confira seus votos
      </h1>
      <ul className="ledger" data-scroll>
        <li>
          <button type="button" className="entry" aria-disabled={busy || undefined} onClick={() => edit(PATHS.email)}>
            <span>E-mail</span>
            <span className="entry-vote">{ballot.email}</span>
          </button>
        </li>
        {QUESTIONS.map((question, index) => (
          <li key={question}>
            <button
              type="button"
              className="entry"
              aria-disabled={busy || undefined}
              onClick={() => edit(questionPath(index))}
            >
              <span>{question}</span>
              <span className="entry-vote">{ballot.votes[index]}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="review-close plate">
        <Action stamp busy={busy} onPress={() => void send()}>
          Enviar votos
        </Action>
        <p className={notice === "failed" || notice === "closed" ? "notice notice-alert" : "notice"} role="status" aria-live="polite">
          {MESSAGES[notice]}
        </p>
      </div>
    </section>
  );
}
