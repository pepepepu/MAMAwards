import { useEffect, useState } from "react";
import { describeCountdown, formatCountdown, secondsUntil, toCountdown } from "../core/event.ts";

const TICK = 250;

export function Countdown() {
  const [total, setTotal] = useState(() => secondsUntil(Date.now()));
  const finished = total === 0;

  useEffect(() => {
    if (finished) return;
    const timer = window.setInterval(() => setTotal(secondsUntil(Date.now())), TICK);
    return () => window.clearInterval(timer);
  }, [finished]);

  const countdown = toCountdown(total);

  return (
    <section className="countdown">
      <h1 className="unseen" tabIndex={-1} data-step-title>
        Contagem regressiva
      </h1>
      {finished ? (
        <p className="started" role="status">
          Começou
        </p>
      ) : (
        <p className="clock" role="timer" aria-label={describeCountdown(countdown)}>
          {formatCountdown(countdown)
            .split(/(:)/)
            .map((part, index) => (
              <span key={index} className={part === ":" ? "colon" : undefined}>
                {part}
              </span>
            ))}
        </p>
      )}
    </section>
  );
}
