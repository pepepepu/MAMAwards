import { useEffect, useState } from "react";
import { isPhase, phaseAt, type Phase } from "../core/schedule.ts";

function readPhase(): Phase {
  const forced: unknown = import.meta.env.DEV ? import.meta.env.VITE_PHASE : undefined;
  return isPhase(forced) ? forced : phaseAt(Date.now());
}

export function usePhase(): Phase {
  const [phase, setPhase] = useState(readPhase);

  useEffect(() => {
    const timer = window.setInterval(() => setPhase(readPhase()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return phase;
}
