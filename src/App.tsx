import { useEffect, useRef, useState } from "react";
import { Countdown } from "./screens/Countdown.tsx";
import { Opening } from "./screens/Opening.tsx";
import { Suggest } from "./screens/Suggest.tsx";
import { FilmLayer } from "./ui/FilmLayer.tsx";
import { hasFinePointer } from "./ui/motion.ts";
import { useSplice } from "./ui/useSplice.ts";

type Screen = "opening" | "suggest" | "countdown";

export function App() {
  const [screen, setScreen] = useState<Screen>("opening");
  const stageRef = useRef<HTMLElement>(null);
  const shown = useRef<Screen>(screen);
  const capture = useSplice(stageRef, screen);

  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    const stage = stageRef.current;
    const field = hasFinePointer() ? stage?.querySelector<HTMLElement>(".line") : null;
    const target = field ?? stage?.querySelector<HTMLElement>("[data-step-title]");
    target?.focus({ preventScroll: true });
  }, [screen]);

  const show = (next: Screen) => {
    capture();
    setScreen(next);
  };

  return (
    <>
      <FilmLayer />
      <div className="sheet">
        <main ref={stageRef} className="stage">
          {screen === "opening" && <Opening onStart={() => show("suggest")} />}
          {screen === "suggest" && <Suggest onFinish={() => show("countdown")} />}
          {screen === "countdown" && <Countdown />}
        </main>
      </div>
    </>
  );
}
