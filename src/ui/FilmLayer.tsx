import { memo, useEffect, useRef } from "react";
import {
  FRAME_MS,
  GRAIN_MARGIN,
  createInkTexture,
  drawFibres,
  drawGrain,
  drawPaper,
  exposureAt,
  grainTransform,
} from "../core/paperFilm.ts";
import { prefersReducedMotion, watchReducedMotion } from "./motion.ts";

const RESIZE_DELAY = 160;
const MAX_RATIO = 2;
const PAPER_RATIO = 0.5;

function fit(canvas: HTMLCanvasElement, width: number, height: number) {
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
}

export const FilmLayer = memo(function FilmLayer() {
  const paperRef = useRef<HTMLCanvasElement>(null);
  const fibreRef = useRef<HTMLCanvasElement>(null);
  const grainRef = useRef<HTMLCanvasElement>(null);
  const exposureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const paper = paperRef.current;
    const fibre = fibreRef.current;
    const grain = grainRef.current;
    const exposure = exposureRef.current;
    if (!paper || !fibre || !grain || !exposure) return;

    const root = document.documentElement;
    const texture = createInkTexture();
    if (texture) root.style.setProperty("--ink-texture", `url("${texture}")`);

    let frame = 0;
    let timer = 0;
    let resizeTimer = 0;
    let laidWidth = 0;
    let laidHeight = 0;

    const lay = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (width === laidWidth && height <= laidHeight) return;
      laidWidth = width;
      laidHeight = height;
      const ratio = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
      drawPaper(paper, Math.ceil(width * PAPER_RATIO), Math.ceil(height * PAPER_RATIO));
      drawFibres(fibre, width, height, ratio);
      drawGrain(grain, width, height, ratio);
      fit(paper, width, height);
      fit(fibre, width, height);
      fit(grain, width + GRAIN_MARGIN * 2, height + GRAIN_MARGIN * 2);
    };

    const show = () => {
      grain.style.transform = grainTransform(frame);
      exposure.style.opacity = exposureAt(frame).toFixed(4);
    };

    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };

    const play = () => {
      stop();
      if (document.hidden || prefersReducedMotion()) return;
      timer = window.setInterval(() => {
        frame += 1;
        show();
      }, FRAME_MS);
    };

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(lay, RESIZE_DELAY);
    };

    lay();
    show();
    play();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", play);
    const unwatch = watchReducedMotion(play);

    return () => {
      stop();
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", play);
      unwatch();
      root.style.removeProperty("--ink-texture");
    };
  }, []);

  return (
    <>
      <canvas ref={paperRef} className="paper" aria-hidden="true" />
      <div className="film" aria-hidden="true">
        <canvas ref={fibreRef} className="film-fibre" />
        <canvas ref={grainRef} className="film-grain" />
        <div ref={exposureRef} className="film-exposure" />
      </div>
    </>
  );
});
