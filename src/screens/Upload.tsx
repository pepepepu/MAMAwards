import { useRef, useState, type ChangeEvent } from "react";
import { parseResults, type Results } from "../core/results.ts";
import { Action } from "../ui/Action.tsx";

interface UploadProps {
  results: Results | null;
  onLoad: (results: Results | null) => void;
  onStart: () => void;
}

export function Upload({ results, onLoad, onStart }: UploadProps) {
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const source = await file.text().catch(() => "");
    input.value = "";
    const parsed = parseResults(source);
    if ("error" in parsed) {
      setError(parsed.error);
      onLoad(null);
      return;
    }
    setError("");
    onLoad(parsed.results);
  };

  const counted = results ? `${results.ballots} ${results.ballots === 1 ? "pessoa votou" : "pessoas votaram"}` : "";

  return (
    <section className="step">
      <div className="plate">
        <h1 className="question" tabIndex={-1} data-step-title>
          {results ? "Tudo pronto" : "Envie os votos"}
        </h1>
      </div>
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        aria-label="Arquivo JSON com os votos"
        hidden
        onChange={(event) => void read(event)}
      />
      <div className="actions plate">
        {results && (
          <Action stamp onPress={onStart}>
            Começar
          </Action>
        )}
        <Action onPress={() => picker.current?.click()}>{results ? "Trocar arquivo" : "Escolher arquivo"}</Action>
      </div>
      <div className="footnote plate">
        <p className={error ? "notice notice-alert" : "notice"} role="status" aria-live="polite">
          {error || counted}
        </p>
      </div>
    </section>
  );
}
