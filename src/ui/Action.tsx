import type { ReactNode } from "react";

interface ActionProps {
  children: ReactNode;
  submit?: boolean;
  busy?: boolean;
  stamp?: boolean;
  pressed?: boolean;
  onPress?: () => void;
}

export function Action({ children, submit = false, busy = false, stamp = false, pressed, onPress }: ActionProps) {
  return (
    <button
      type={submit ? "submit" : "button"}
      className={stamp ? "action action-stamp" : "action"}
      aria-pressed={pressed}
      aria-disabled={busy || undefined}
      onClick={onPress}
    >
      <span className="action-word">{children}</span>
    </button>
  );
}
