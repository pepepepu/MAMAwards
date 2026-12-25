import { Action } from "../ui/Action.tsx";
import { BrandMark } from "../ui/BrandMark.tsx";

interface OpeningProps {
  onStart: () => void;
}

export function Opening({ onStart }: OpeningProps) {
  return (
    <section className="opening">
      <h1 className="plate" tabIndex={-1} data-step-title>
        <BrandMark />
      </h1>
      <Action stamp onPress={onStart}>
        Começar
      </Action>
    </section>
  );
}
