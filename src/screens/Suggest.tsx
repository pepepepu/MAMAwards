import { useRef, useState, type FormEvent } from "react";
import { CATEGORY_MAX, cleanCategory, sendSuggestion } from "../services/suggestions.ts";
import { Action } from "../ui/Action.tsx";
import { hasFinePointer } from "../ui/motion.ts";

interface SuggestProps {
  onFinish: () => void;
}

type Notice = "idle" | "sending" | "empty" | "sent" | "local" | "failed";

const MESSAGES: Record<Notice, string> = {
  idle: "",
  sending: "Enviando…",
  empty: "Escreva uma categoria para enviar.",
  sent: "Categoria enviada — mande outra ou finalize",
  local: "Modo local: categoria aceita, sem envio de e-mail",
  failed: "Não foi possível enviar. Tente de novo ou apague o texto para finalizar.",
};

export function Suggest({ onFinish }: SuggestProps) {
  const [notice, setNotice] = useState<Notice>("idle");
  const sending = useRef(false);
  const finishing = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const busy = notice === "sending";

  const settleField = () => {
    if (hasFinePointer()) field.current?.focus({ preventScroll: true });
    else field.current?.blur();
  };

  const send = async () => {
    if (sending.current) return;
    const text = field.current?.value ?? "";
    if (cleanCategory(text) === "") {
      setNotice("empty");
      settleField();
      return;
    }
    sending.current = true;
    setNotice("sending");
    const result = await sendSuggestion(text);
    sending.current = false;
    if (result === "sent" || result === "local") {
      if (field.current) field.current.value = "";
      if (finishing.current) {
        onFinish();
        return;
      }
    }
    finishing.current = false;
    setNotice(result);
    settleField();
  };

  const clearAlert = () => {
    if (notice === "empty" || notice === "failed") setNotice("idle");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send();
  };

  const finish = () => {
    if (!sending.current && cleanCategory(field.current?.value ?? "") === "") {
      onFinish();
      return;
    }
    finishing.current = true;
    void send();
  };

  return (
    <form className="suggest" noValidate onSubmit={submit}>
      <div className="plate">
        <h1 id="pergunta" className="question" tabIndex={-1} data-step-title>
          Qual categoria você gostaria?
        </h1>
      </div>
      <div className="field plate">
        <input
          ref={field}
          className="line"
          type="text"
          name="category"
          aria-labelledby="pergunta"
          aria-describedby="aviso"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={CATEGORY_MAX}
          placeholder="Escreva sua ideia"
          readOnly={busy}
          defaultValue=""
          onInput={clearAlert}
        />
      </div>
      <div className="actions plate">
        <Action submit busy={busy}>
          Enviar
        </Action>
        <Action onPress={finish}>Finalizar</Action>
      </div>
      <div className="footnote plate">
        <p
          id="aviso"
          className={notice === "failed" || notice === "empty" ? "notice notice-alert" : "notice"}
          role="status"
          aria-live="polite"
        >
          {MESSAGES[notice]}
        </p>
      </div>
    </form>
  );
}
