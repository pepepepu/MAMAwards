import { useRef, useState, type FormEvent } from "react";
import { unlockShow, type UnlockResult } from "../services/show.ts";
import { Action } from "../ui/Action.tsx";

interface UnlockProps {
  onOpen: () => void;
}

type Notice = "idle" | "empty" | "sending" | Exclude<UnlockResult, "open">;

const MESSAGES: Record<Notice, string> = {
  idle: "",
  empty: "Escreva a palavra-passe.",
  sending: "Conferindo…",
  wrong: "Palavra-passe incorreta.",
  early: "Os resultados abrem às 13h55.",
  failed: "Não foi possível conferir. Tente de novo.",
};

export function Unlock({ onOpen }: UnlockProps) {
  const [notice, setNotice] = useState<Notice>("idle");
  const sending = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const busy = notice === "sending";
  const alert = !busy && notice !== "idle";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending.current) return;
    const passphrase = field.current?.value.trim() ?? "";
    if (passphrase === "") {
      setNotice("empty");
      field.current?.focus({ preventScroll: true });
      return;
    }
    sending.current = true;
    setNotice("sending");
    const result = await unlockShow(passphrase);
    sending.current = false;
    if (result === "open") {
      onOpen();
      return;
    }
    setNotice(result);
    field.current?.focus({ preventScroll: true });
  };

  return (
    <form className="step" noValidate onSubmit={(event) => void submit(event)}>
      <div className="plate">
        <h1 id="pergunta" className="question" tabIndex={-1} data-step-title>
          Qual é a palavra-passe?
        </h1>
      </div>
      <div className="field plate">
        <input
          ref={field}
          className="line"
          type="password"
          name="passphrase"
          aria-labelledby="pergunta"
          aria-describedby="aviso"
          aria-invalid={alert || undefined}
          autoComplete="off"
          enterKeyHint="go"
          maxLength={200}
          readOnly={busy}
          onInput={() => alert && setNotice("idle")}
        />
      </div>
      <div className="actions plate">
        <Action submit busy={busy}>
          Entrar
        </Action>
      </div>
      <div className="footnote plate">
        <p id="aviso" className={alert ? "notice notice-alert" : "notice"} role="status" aria-live="polite">
          {MESSAGES[notice]}
        </p>
      </div>
    </form>
  );
}
