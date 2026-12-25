import { GRAIN_TILE, createRandom, frameSeed, writeGrain } from "./paperFilm.ts";

export const SPLICE_FPS = 13;
export const FRAME_LINE = 30;

export interface SpliceFrame {
  roll: number;
  x: number;
  y: number;
  turn: number;
  grain: number;
  shade: number;
  flash: number;
  leak: number;
}

const ROLL = [0, 0.012, -0.02, 0.17, 0.56, 0.9, 1.04, 0.982, 1.008, 1] as const;
const SHAKE = [4, 7, 9, 12, 10, 12, 8, 5, 3, 1.2] as const;
const GRAIN = [0.45, 0.7, 0.9, 1, 1, 1, 0.9, 0.7, 0.5, 0.25] as const;
const SHADE = [0.02, 0.03, 0.04, 0.05, 0.04, 0.05, 0.04, 0.03, 0.01, 0] as const;
const FLASH = [0, 0, 0, 0, 0.32, 0, 0, 0, 0, 0] as const;
const LEAK = [0, 0, 0.35, 0.6, 1, 0.7, 0.3, 0, 0, 0] as const;

export function planSplice(seed: number): SpliceFrame[] {
  const random = createRandom(seed);
  let side = random() < 0.5 ? -1 : 1;
  return ROLL.map((roll, index) => {
    side = -side;
    const reach = SHAKE[index]!;
    return {
      roll,
      x: side * reach * (0.45 + random() * 0.55),
      y: (random() - 0.5) * reach,
      turn: (random() - 0.5) * reach * 0.07,
      grain: GRAIN[index]!,
      shade: SHADE[index]!,
      flash: FLASH[index]!,
      leak: LEAK[index]!,
    };
  });
}

export function placeFrames({ roll, x, y, turn }: SpliceFrame, height: number): { leaving: string; arriving: string } {
  const travel = height + FRAME_LINE;
  const place = (offset: number) =>
    `translate3d(${x.toFixed(1)}px, ${(offset + y).toFixed(1)}px, 0) rotate(${turn.toFixed(2)}deg)`;
  return { leaving: place(-roll * travel), arriving: place((1 - roll) * travel) };
}

let grainTile: HTMLCanvasElement | null = null;

export function coarseGrain(): HTMLCanvasElement | null {
  if (grainTile) return grainTile;
  const tile = document.createElement("canvas");
  tile.width = GRAIN_TILE;
  tile.height = GRAIN_TILE;
  const context = tile.getContext("2d");
  if (!context) return null;
  const image = context.createImageData(GRAIN_TILE, GRAIN_TILE);
  writeGrain(image.data, GRAIN_TILE, frameSeed(77));
  for (let index = 3; index < image.data.length; index += 4) image.data[index] = image.data[index]! * 2.6;
  context.putImageData(image, 0, 0);
  grainTile = tile;
  return tile;
}

function drawFrameLine(context: CanvasRenderingContext2D, width: number, y: number, random: () => number): void {
  context.fillStyle = "rgba(23, 18, 14, 0.94)";
  context.beginPath();
  const steps = Math.ceil(width / 60);
  context.moveTo(-20, y);
  for (let step = 0; step <= steps; step += 1) context.lineTo((step / steps) * (width + 20), y + random() * 1.6);
  for (let step = steps; step >= 0; step -= 1) {
    context.lineTo((step / steps) * (width + 20), y + FRAME_LINE - random() * 1.6);
  }
  context.lineTo(-20, y + FRAME_LINE);
  context.closePath();
  context.fill();
}

function drawScratches(context: CanvasRenderingContext2D, width: number, height: number, seed: number, frame: number) {
  const lane = createRandom(seed + 5);
  const random = createRandom(seed + frame * 31 + 9);
  for (let index = 0; index < 4; index += 1) {
    const x = lane() * width + (random() - 0.5) * 9;
    const light = lane() < 0.4;
    if (random() < 0.28) continue;
    const top = random() < 0.5 ? 0 : random() * height * 0.5;
    const bottom = random() < 0.5 ? height : height * (0.5 + random() * 0.5);
    context.strokeStyle = light ? "rgba(255, 250, 238, 0.75)" : `rgba(40, 28, 18, ${0.22 + random() * 0.3})`;
    context.lineWidth = 0.7 + random() * 0.9;
    context.beginPath();
    context.moveTo(x, top);
    context.lineTo(x + (random() - 0.5) * 5, bottom);
    context.stroke();
  }
}

function drawDust(context: CanvasRenderingContext2D, width: number, height: number, random: () => number): void {
  const total = 7 + Math.round(random() * 9);
  for (let index = 0; index < total; index += 1) {
    const size = 0.8 + random() * random() * 5;
    context.fillStyle = random() < 0.35 ? "rgba(255, 250, 238, 0.85)" : `rgba(30, 21, 14, ${0.4 + random() * 0.4})`;
    context.beginPath();
    context.ellipse(random() * width, random() * height, size, size * (0.4 + random() * 0.6), random() * 3, 0, 7);
    context.fill();
  }
  const x = random() * width;
  const y = random() * height;
  const reach = 30 + random() * 80;
  const angle = random() * 6.3;
  const curl = () => (random() - 0.5) * reach * 1.6;
  context.strokeStyle = "rgba(30, 21, 14, 0.6)";
  context.lineWidth = 1.1;
  context.beginPath();
  context.moveTo(x, y);
  context.bezierCurveTo(
    x + curl(),
    y + curl(),
    x + curl(),
    y + curl(),
    x + Math.cos(angle) * reach,
    y + Math.sin(angle) * reach,
  );
  context.stroke();
}

export function drawSplice(
  canvas: HTMLCanvasElement,
  ratio: number,
  frame: SpliceFrame,
  index: number,
  seed: number,
): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.width / ratio;
  const height = canvas.height / ratio;
  const random = createRandom(seed + index * 97 + 3);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.globalAlpha = 1;
  context.clearRect(0, 0, width, height);

  if (frame.leak > 0) {
    const fromLeft = seed % 2 === 0;
    const reach = width * (0.3 + random() * 0.25);
    const glow = context.createLinearGradient(fromLeft ? 0 : width, 0, fromLeft ? reach : width - reach, height * 0.2);
    glow.addColorStop(0, `rgba(176, 82, 28, ${0.34 * frame.leak})`);
    glow.addColorStop(0.45, `rgba(214, 142, 66, ${0.17 * frame.leak})`);
    glow.addColorStop(1, "rgba(214, 142, 66, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }
  if (frame.flash > 0) {
    context.fillStyle = `rgba(255, 249, 234, ${frame.flash})`;
    context.fillRect(0, 0, width, height);
  }
  if (frame.shade > 0) {
    context.fillStyle = `rgba(38, 26, 16, ${frame.shade})`;
    context.fillRect(0, 0, width, height);
  }

  const line = (1 - frame.roll) * (height + FRAME_LINE) - FRAME_LINE + frame.y;
  if (line < height && line > -FRAME_LINE) drawFrameLine(context, width, line, random);
  drawScratches(context, width, height, seed, index);
  drawDust(context, width, height, random);

  const tile = coarseGrain();
  const pattern = tile && context.createPattern(tile, "repeat");
  if (!pattern) return;
  const scale = 1.7 * ratio;
  context.globalAlpha = frame.grain;
  context.fillStyle = pattern;
  context.setTransform(scale, 0, 0, scale, -random() * GRAIN_TILE * scale, -random() * GRAIN_TILE * scale);
  context.fillRect(0, 0, canvas.width / scale + GRAIN_TILE, canvas.height / scale + GRAIN_TILE);
}
