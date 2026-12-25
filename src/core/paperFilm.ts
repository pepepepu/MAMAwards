export const FILM_FPS = 11;
export const FRAME_MS = 1000 / FILM_FPS;
export const GRAIN_TILE = 288;
export const EXPOSURE_RANGE = 0.01;
export const INK_TILE = 192;
export const GRAIN_MARGIN = 144;
export const PAPER_SEED = 2026;

type Rgb = readonly [number, number, number];

const PAPER_LIGHT: Rgb = [247, 243, 234];
const PAPER_BASE: Rgb = [241, 237, 228];
const PAPER_EDGE: Rgb = [230, 223, 209];
const GRAIN_DARK: Rgb = [46, 36, 26];
const GRAIN_LIGHT: Rgb = [255, 249, 236];

const GRAIN_DARK_GAIN = 11;
const GRAIN_LIGHT_GAIN = 17;
const GRAIN_LIMIT = 46;

export interface Fibre {
  x: number;
  y: number;
  bendX: number;
  bendY: number;
  endX: number;
  endY: number;
  light: boolean;
  alpha: number;
  width: number;
}

export function createRandom(seed: number): () => number {
  let state = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function frameSeed(frame: number): number {
  return Math.imul(frame + 1, 0x5bd1e995) >>> 0;
}

export function exposureAt(frame: number): number {
  const wave = Math.sin(frame * 0.21) * 0.6 + Math.sin(frame * 0.083 + 1.3) * 0.4;
  return ((wave + 1) / 2) * EXPOSURE_RANGE;
}

function fillNoise(target: Float32Array, random: () => number): void {
  for (let index = 0; index < target.length; index += 1) {
    target[index] = random() + random() + random() - 1.5;
  }
}

function clump(source: Float32Array, size: number, x: number, y: number): number {
  const left = x === 0 ? size - 1 : x - 1;
  const right = x === size - 1 ? 0 : x + 1;
  const row = y * size;
  const above = (y === 0 ? size - 1 : y - 1) * size;
  const below = (y === size - 1 ? 0 : y + 1) * size;
  return (
    source[row + x]! * 1.9 +
    (source[row + left]! + source[row + right]! + source[above + x]! + source[below + x]!) * 0.34 +
    (source[above + left]! + source[above + right]! + source[below + left]! + source[below + right]!) * 0.12
  );
}

export function writeGrain(pixels: Uint8ClampedArray, size: number, seed: number): void {
  const noise = new Float32Array(size * size);
  fillNoise(noise, createRandom(seed));
  for (let y = 0, offset = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1, offset += 4) {
      const value = clump(noise, size, x, y);
      const tone = value < 0 ? GRAIN_DARK : GRAIN_LIGHT;
      const gain = value < 0 ? GRAIN_DARK_GAIN : GRAIN_LIGHT_GAIN;
      pixels[offset] = tone[0];
      pixels[offset + 1] = tone[1];
      pixels[offset + 2] = tone[2];
      pixels[offset + 3] = Math.min(GRAIN_LIMIT, Math.abs(value) * gain);
    }
  }
}

export function writeInk(pixels: Uint8ClampedArray, size: number, seed: number): void {
  const noise = new Float32Array(size * size);
  fillNoise(noise, createRandom(seed));
  for (let y = 0, offset = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1, offset += 4) {
      const value = Math.max(0, clump(noise, size, x, y) - 0.4);
      pixels[offset] = 0;
      pixels[offset + 1] = 0;
      pixels[offset + 2] = 0;
      pixels[offset + 3] = 255 - Math.min(52, value * 24);
    }
  }
}

function lattice(columns: number, rows: number, seed: number): Float32Array {
  const random = createRandom(seed);
  const grid = new Float32Array(columns * rows);
  for (let index = 0; index < grid.length; index += 1) grid[index] = random();
  return grid;
}

const ease = (value: number) => value * value * (3 - 2 * value);

function sampleLattice(grid: Float32Array, columns: number, x: number, y: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const mixX = ease(x - left);
  const mixY = ease(y - top);
  const start = top * columns + left;
  const upper = grid[start]! + (grid[start + 1]! - grid[start]!) * mixX;
  const lower = grid[start + columns]! + (grid[start + columns + 1]! - grid[start + columns]!) * mixX;
  return upper + (lower - upper) * mixY;
}

export function writePaper(pixels: Uint8ClampedArray, width: number, height: number, seed: number): void {
  const wide = 190;
  const close = 46;
  const wideColumns = Math.ceil(width / wide) + 2;
  const closeColumns = Math.ceil(width / close) + 2;
  const wideGrid = lattice(wideColumns, Math.ceil(height / wide) + 2, seed);
  const closeGrid = lattice(closeColumns, Math.ceil(height / close) + 2, seed + 1);
  const random = createRandom(seed + 2);
  const reach = Math.min(width, height) * 0.42;

  for (let y = 0, offset = 0; y < height; y += 1) {
    const edgeY = Math.min(y, height - 1 - y);
    for (let x = 0; x < width; x += 1, offset += 4) {
      const edge = Math.min(1, Math.min(edgeY, Math.min(x, width - 1 - x)) / reach);
      const falloff = 1 - ease(edge);
      const light = 1 - Math.min(1, Math.hypot(x / width - 0.36, (y / height - 0.26) * 0.9) / 0.95);
      const cloud =
        sampleLattice(wideGrid, wideColumns, x / wide, y / wide) * 0.68 +
        sampleLattice(closeGrid, closeColumns, x / close, y / close) * 0.32 -
        0.5;
      const lift = Math.max(-1, Math.min(1, light * 1.15 - 0.25 + cloud * 0.62 - falloff * 0.72));
      const target = lift < 0 ? PAPER_EDGE : PAPER_LIGHT;
      const weight = Math.abs(lift);
      const tooth = (random() - 0.5) * 3.2;
      pixels[offset] = PAPER_BASE[0] + (target[0] - PAPER_BASE[0]) * weight + tooth;
      pixels[offset + 1] = PAPER_BASE[1] + (target[1] - PAPER_BASE[1]) * weight + tooth;
      pixels[offset + 2] = PAPER_BASE[2] + (target[2] - PAPER_BASE[2]) * weight + tooth;
      pixels[offset + 3] = 255;
    }
  }
}

export function createFibres(width: number, height: number, seed: number): Fibre[] {
  const random = createRandom(seed + 7);
  const total = Math.round((width * height) / 1500);
  return Array.from({ length: total }, () => {
    const x = random() * width;
    const y = random() * height;
    const angle = random() * Math.PI * 2;
    const length = 5 + random() * random() * 26;
    const bend = (random() - 0.5) * length * 0.7;
    const endX = x + Math.cos(angle) * length;
    const endY = y + Math.sin(angle) * length;
    return {
      x,
      y,
      bendX: (x + endX) / 2 - Math.sin(angle) * bend,
      bendY: (y + endY) / 2 + Math.cos(angle) * bend,
      endX,
      endY,
      light: random() < 0.55,
      alpha: 0.05 + random() * 0.09,
      width: 0.4 + random() * 0.45,
    };
  });
}

export function drawPaper(canvas: HTMLCanvasElement, width: number, height: number): void {
  const context = canvas.getContext("2d");
  if (!context || width < 1 || height < 1) return;
  canvas.width = width;
  canvas.height = height;
  const image = context.createImageData(width, height);
  writePaper(image.data, width, height, PAPER_SEED);
  context.putImageData(image, 0, 0);
}

export function drawFibres(canvas: HTMLCanvasElement, width: number, height: number, ratio: number): void {
  const context = canvas.getContext("2d");
  if (!context || width < 1 || height < 1) return;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(ratio, ratio);
  context.lineCap = "round";
  for (const fibre of createFibres(width, height, PAPER_SEED)) {
    const tone = fibre.light ? "255, 249, 236" : "92, 72, 50";
    context.strokeStyle = `rgba(${tone}, ${fibre.light ? fibre.alpha * 1.6 : fibre.alpha})`;
    context.lineWidth = fibre.width;
    context.beginPath();
    context.moveTo(fibre.x, fibre.y);
    context.quadraticCurveTo(fibre.bendX, fibre.bendY, fibre.endX, fibre.endY);
    context.stroke();
  }
}

export function createInkTexture(): string | null {
  const tile = document.createElement("canvas");
  tile.width = INK_TILE;
  tile.height = INK_TILE;
  const context = tile.getContext("2d");
  if (!context) return null;
  const image = context.createImageData(INK_TILE, INK_TILE);
  writeInk(image.data, INK_TILE, PAPER_SEED + 11);
  context.putImageData(image, 0, 0);
  return tile.toDataURL("image/png");
}

export function drawGrain(canvas: HTMLCanvasElement, width: number, height: number, ratio: number): void {
  const context = canvas.getContext("2d");
  const tile = document.createElement("canvas");
  tile.width = GRAIN_TILE;
  tile.height = GRAIN_TILE;
  const tileContext = tile.getContext("2d");
  if (!context || !tileContext || width < 1 || height < 1) return;
  const image = tileContext.createImageData(GRAIN_TILE, GRAIN_TILE);
  writeGrain(image.data, GRAIN_TILE, frameSeed(0));
  tileContext.putImageData(image, 0, 0);
  canvas.width = Math.round((width + GRAIN_MARGIN * 2) * ratio);
  canvas.height = Math.round((height + GRAIN_MARGIN * 2) * ratio);
  const pattern = context.createPattern(tile, "repeat");
  if (!pattern) return;
  context.fillStyle = pattern;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

export function grainTransform(frame: number): string {
  const seed = frameSeed(frame);
  const shift = (value: number) => (value % (GRAIN_MARGIN * 2 + 1)) - GRAIN_MARGIN;
  const flipX = seed & 0x1000000 ? -1 : 1;
  const flipY = seed & 0x2000000 ? -1 : 1;
  return `translate3d(${shift(seed)}px, ${shift(seed >>> 9)}px, 0) scale(${flipX}, ${flipY})`;
}
