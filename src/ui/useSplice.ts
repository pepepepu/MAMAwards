import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { SPLICE_FPS, coarseGrain, drawSplice, placeFrames, planSplice } from "../core/splice.ts";
import { prefersReducedMotion } from "./motion.ts";

const MOST_PIXELS = 700_000;

function createGhost(stage: HTMLElement): HTMLElement {
  const ghost = stage.cloneNode(true) as HTMLElement;
  const box = stage.getBoundingClientRect();
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  ghost.classList.add("ghost");
  ghost.querySelectorAll("[id], [name]").forEach((node) => {
    node.removeAttribute("id");
    node.removeAttribute("name");
  });
  const typed = stage.querySelector("input");
  const copy = ghost.querySelector("input");
  if (typed && copy) copy.value = typed.value;
  ghost.style.left = `${box.left}px`;
  ghost.style.top = `${box.top}px`;
  ghost.style.width = `${box.width}px`;
  ghost.style.height = `${box.height}px`;
  stage.parentElement?.append(ghost);
  const scrolled = stage.querySelector("[data-scroll]");
  const still = ghost.querySelector("[data-scroll]");
  if (scrolled && still) still.scrollTop = scrolled.scrollTop;
  return ghost;
}

function createDamage(stage: HTMLElement, ratio: number): HTMLCanvasElement {
  const damage = document.createElement("canvas");
  damage.className = "splice";
  damage.setAttribute("aria-hidden", "true");
  damage.width = Math.round(window.innerWidth * ratio);
  damage.height = Math.round(window.innerHeight * ratio);
  stage.parentElement?.append(damage);
  return damage;
}

export function useSplice(stageRef: RefObject<HTMLElement | null>, key: string): () => void {
  const ghostRef = useRef<HTMLElement | null>(null);
  const settleRef = useRef<() => void>(() => undefined);
  const shown = useRef(key);

  const capture = useCallback(() => {
    settleRef.current();
    const stage = stageRef.current;
    if (!stage || prefersReducedMotion()) return;
    ghostRef.current = createGhost(stage);
  }, [stageRef]);

  useLayoutEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    const stage = stageRef.current;
    const ghost = ghostRef.current;
    ghostRef.current = null;
    if (!stage || !ghost) return;

    const height = window.innerHeight;
    const ratio = Math.min(1, Math.sqrt(MOST_PIXELS / (window.innerWidth * height)));
    const damage = createDamage(stage, ratio);
    const seed = Math.floor(Math.random() * 100000);
    const frames = planSplice(seed);
    const timeline = gsap.timeline();

    const settle = () => {
      timeline.kill();
      gsap.set(stage, { clearProps: "transform,willChange" });
      ghost.remove();
      damage.remove();
      settleRef.current = () => undefined;
    };
    settleRef.current = settle;

    const show = (index: number) => {
      const frame = frames[index]!;
      const { leaving, arriving } = placeFrames(frame, height);
      ghost.style.transform = leaving;
      stage.style.transform = arriving;
      drawSplice(damage, ratio, frame, index, seed);
    };

    stage.style.willChange = "transform";
    ghost.style.willChange = "transform";
    show(0);
    frames.slice(1).forEach((_, index) => timeline.call(show, [index + 1], (index + 1) / SPLICE_FPS));
    timeline.call(settle, undefined, frames.length / SPLICE_FPS);
  }, [stageRef, key]);

  useLayoutEffect(() => {
    const warm = window.setTimeout(coarseGrain, 400);
    return () => {
      window.clearTimeout(warm);
      settleRef.current();
    };
  }, []);

  return capture;
}
