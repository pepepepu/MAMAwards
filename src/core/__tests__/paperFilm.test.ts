import { describe, expect, it } from "vitest";
import {
  EXPOSURE_RANGE,
  FILM_FPS,
  createFibres,
  exposureAt,
  GRAIN_MARGIN,
  frameSeed,
  grainTransform,
  writeGrain,
  writeInk,
  writePaper,
} from "../paperFilm.ts";

const SIZE = 64;
const pixels = (width = SIZE, height = SIZE) => new Uint8ClampedArray(width * height * 4);

const grain = (seed: number) => {
  const target = pixels();
  writeGrain(target, SIZE, seed);
  return target;
};

const linear = (value: number) => {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
};

const luminance = (red: number, green: number, blue: number) =>
  0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);

const INKS = [
  [23, 20, 18],
  [84, 75, 67],
  [122, 31, 29],
] as const;

describe("película", () => {
  it("corre entre 10 e 12 quadros por segundo", () => {
    expect(FILM_FPS).toBeGreaterThanOrEqual(10);
    expect(FILM_FPS).toBeLessThanOrEqual(12);
  });

  it("repete o grão para a mesma semente e renova a cada quadro", () => {
    expect(grain(frameSeed(4))).toEqual(grain(frameSeed(4)));
    expect(grain(frameSeed(4))).not.toEqual(grain(frameSeed(5)));
    expect(new Set(Array.from({ length: 500 }, (_, frame) => frameSeed(frame))).size).toBe(500);
  });

  it("desloca o grão pronto sem descobrir a borda da tela", () => {
    const moves = Array.from({ length: 400 }, (_, frame) => grainTransform(frame));
    expect(new Set(moves).size).toBeGreaterThan(395);
    for (const move of moves) {
      const [x, y] = move.match(/-?\d+(?=px)/g)!.map(Number);
      expect(Math.abs(x!)).toBeLessThanOrEqual(GRAIN_MARGIN);
      expect(Math.abs(y!)).toBeLessThanOrEqual(GRAIN_MARGIN);
    }
  });

  it("mantém o grão translúcido", () => {
    const target = grain(frameSeed(1));
    let total = 0;
    let peak = 0;
    for (let index = 3; index < target.length; index += 4) {
      total += target[index]!;
      peak = Math.max(peak, target[index]!);
    }
    expect(peak).toBeLessThanOrEqual(46);
    expect(total / (SIZE * SIZE)).toBeLessThan(20);
    expect(total).toBeGreaterThan(0);
  });

  it("respira cerca de 1% sem saltos entre quadros", () => {
    const values = Array.from({ length: 2000 }, (_, frame) => exposureAt(frame));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThanOrEqual(EXPOSURE_RANGE);
    const jumps = values.slice(1).map((value, index) => Math.abs(value - values[index]!));
    expect(Math.max(...jumps)).toBeLessThan(0.001);
  });
});

describe("papel e tinta", () => {
  it("varia o tom sem chegar ao branco e preserva o contraste das tintas", () => {
    const target = pixels(240, 180);
    writePaper(target, 240, 180, 2026);
    let darkest = 1;
    for (let index = 0; index < target.length; index += 4) {
      expect(target[index]).toBeLessThan(255);
      expect(target[index + 2]).toBeLessThan(target[index]!);
      darkest = Math.min(darkest, luminance(target[index]!, target[index + 1]!, target[index + 2]!));
    }
    for (const [red, green, blue] of INKS) {
      expect((darkest + 0.05) / (luminance(red, green, blue) + 0.05)).toBeGreaterThan(4.5);
    }
  });

  it("absorve a tinta sem apagar a letra", () => {
    const target = pixels();
    writeInk(target, SIZE, 1);
    const alphas = Array.from({ length: SIZE * SIZE }, (_, index) => target[index * 4 + 3]!);
    expect(Math.min(...alphas)).toBeGreaterThanOrEqual(200);
    expect(Math.max(...alphas)).toBe(255);
  });

  it("distribui as mesmas fibras para a mesma folha", () => {
    expect(createFibres(390, 844, 1)).toEqual(createFibres(390, 844, 1));
    expect(createFibres(390, 844, 1).length).toBeGreaterThan(100);
  });
});
