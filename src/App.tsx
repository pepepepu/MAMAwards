import { useEffect, useRef, useState } from "react";
import { isOpen } from "./core/ballot.ts";
import {
  PATHS,
  pathAfter,
  pendingPath,
  questionIndex,
  questionPath,
  resolvePath,
  revealPath,
  revealStep,
} from "./core/route.ts";
import { Closed } from "./screens/Closed.tsx";
import { Answer } from "./screens/Answer.tsx";
import { Email } from "./screens/Email.tsx";
import { Opening } from "./screens/Opening.tsx";
import { Question } from "./screens/Question.tsx";
import { Reveal } from "./screens/Reveal.tsx";
import { Review } from "./screens/Review.tsx";
import { Sent } from "./screens/Sent.tsx";
import { Unlock } from "./screens/Unlock.tsx";
import { Upload } from "./screens/Upload.tsx";
import { loadShow, saveShow, type Show } from "./services/show.ts";
import { STORAGE_KEY, loadBallot, saveBallot, type Ballot } from "./services/votes.ts";
import { FilmLayer } from "./ui/FilmLayer.tsx";
import { hasFinePointer } from "./ui/motion.ts";
import { usePhase } from "./ui/usePhase.ts";
import { useSplice } from "./ui/useSplice.ts";

export function App() {
  const [ballot, setBallot] = useState(loadBallot);
  const [requested, setRequested] = useState(() => window.location.pathname);
  const [show, setShow] = useState(loadShow);
  const phase = usePhase();
  const { unlocked } = show;
  const ready = show.results !== null;
  const path = resolvePath(requested, phase, ballot, { unlocked, ready });
  const index = questionIndex(path);
  const step = revealStep(path);
  const stageRef = useRef<HTMLElement>(null);
  const shown = useRef(path);
  const capture = useSplice(stageRef, path);

  useEffect(() => {
    if (window.location.pathname !== path) window.history.replaceState(null, "", path);
    if (shown.current === path) return;
    shown.current = path;
    const stage = stageRef.current;
    const field = hasFinePointer() ? stage?.querySelector<HTMLElement>(".line") : null;
    const target = field ?? stage?.querySelector<HTMLElement>("[data-step-title]");
    target?.focus({ preventScroll: true });
  }, [path, requested]);

  useEffect(() => {
    const onTravel = () => {
      const next = window.location.pathname;
      const allowed = resolvePath(next, phase, ballot, { unlocked, ready });
      if (allowed !== path) capture();
      if (allowed !== next) window.history.replaceState(null, "", allowed);
      setRequested(allowed);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setBallot(loadBallot());
    };
    window.addEventListener("popstate", onTravel);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("popstate", onTravel);
      window.removeEventListener("storage", onStorage);
    };
  }, [ballot, path, phase, unlocked, ready, capture]);

  const go = (next: string) => {
    if (next === path) return;
    capture();
    window.history.pushState(null, "", next);
    setRequested(next);
  };

  const store = (next: Ballot) => {
    saveBallot(next);
    setBallot(next);
  };

  const start = () => go(ballot.email === "" ? PATHS.email : pendingPath(ballot));

  const identify = (email: string) => {
    const next = { ...ballot, email };
    store(next);
    go(pendingPath(next));
  };

  const pick = (position: number, answer: string) => {
    const next = { ...ballot, votes: ballot.votes.map((vote, at) => (at === position ? answer : vote)) };
    store(next);
    return pathAfter(position, next);
  };

  const close = () => {
    store({ ...ballot, sent: true });
    go(PATHS.sent);
  };

  const keep = (next: Show) => {
    saveShow(next);
    setShow(next);
  };

  const unlock = () => {
    keep({ ...show, unlocked: true });
    go(PATHS.upload);
  };

  return (
    <>
      <FilmLayer />
      <div className="sheet">
        <main ref={stageRef} className="stage">
          {path === PATHS.opening && <Opening onStart={start} />}
          {path === PATHS.email && <Email email={ballot.email} onIdentify={identify} />}
          {index !== null && isOpen(index) && (
            <Answer
              key={index}
              index={index}
              vote={ballot.votes[index] ?? null}
              onPick={(answer) => pick(index, answer)}
              onGo={go}
              back={index === 0 ? PATHS.email : questionPath(index - 1)}
            />
          )}
          {index !== null && !isOpen(index) && (
            <Question
              key={index}
              index={index}
              vote={ballot.votes[index] ?? null}
              onPick={(option) => pick(index, option)}
              onGo={go}
              back={index === 0 ? PATHS.email : questionPath(index - 1)}
              forward={pathAfter(index, ballot)}
            />
          )}
          {path === PATHS.review && <Review ballot={ballot} onGo={go} onSent={close} />}
          {path === PATHS.sent && <Sent email={ballot.email} />}
          {path === PATHS.closed && <Closed />}
          {path === PATHS.unlock && <Unlock onOpen={unlock} />}
          {path === PATHS.upload && (
            <Upload
              results={show.results}
              onLoad={(results) => keep({ ...show, results })}
              onStart={() => go(revealPath(0))}
            />
          )}
          {step !== null && show.results && <Reveal key={step} step={step} results={show.results} onGo={go} />}
        </main>
      </div>
    </>
  );
}
