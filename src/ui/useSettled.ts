import { useEffect, useRef, type RefObject } from "react";

const SETTLE = 350;

export function useSettled(): RefObject<boolean> {
  const ready = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => (ready.current = true), SETTLE);
    return () => window.clearTimeout(timer);
  }, []);

  return ready;
}
