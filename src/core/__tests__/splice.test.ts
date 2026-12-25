import { describe, expect, it } from "vitest";
import { FRAME_LINE, SPLICE_FPS, placeFrames, planSplice } from "../splice.ts";

const HEIGHT = 900;
const offset = (transform: string) => Number(/, (-?[\d.]+)px, 0\)/.exec(transform)![1]);

describe("emenda da película", () => {
  it("corre em poucos quadros secos e termina em menos de um segundo", () => {
    const frames = planSplice(1);
    expect(SPLICE_FPS).toBeLessThanOrEqual(14);
    expect(frames.length / SPLICE_FPS).toBeLessThan(0.85);
  });

  it("começa na tela antiga e assenta na nova", () => {
    const frames = planSplice(7);
    expect(Math.abs(offset(placeFrames(frames[0]!, HEIGHT).leaving))).toBeLessThan(10);
    expect(offset(placeFrames(frames[0]!, HEIGHT).arriving)).toBeGreaterThan(HEIGHT);
    expect(Math.abs(offset(placeFrames(frames.at(-1)!, HEIGHT).arriving))).toBeLessThan(2);
  });

  it("mantém a linha entre os fotogramas", () => {
    for (const frame of planSplice(3)) {
      const { leaving, arriving } = placeFrames(frame, HEIGHT);
      expect(offset(arriving) - offset(leaving)).toBeCloseTo(HEIGHT + FRAME_LINE, 0);
    }
  });

  it("treme de um lado para o outro e perde força no fim", () => {
    const frames = planSplice(5);
    frames.slice(1).forEach((frame, index) => expect(Math.sign(frame.x)).toBe(-Math.sign(frames[index]!.x)));
    expect(Math.abs(frames.at(-1)!.x)).toBeLessThan(2);
    expect(planSplice(5)).toEqual(frames);
    expect(planSplice(6)).not.toEqual(frames);
  });

  it("tem um único clarão forte", () => {
    expect(planSplice(2).filter(({ flash }) => flash > 0.2)).toHaveLength(1);
  });
});
