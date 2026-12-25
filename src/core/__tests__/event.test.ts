import { describe, expect, it } from "vitest";
import { EVENT_AT, describeCountdown, formatCountdown, secondsUntil, toCountdown } from "../event.ts";

const at = (moment: string) => toCountdown(secondsUntil(Date.parse(moment)));

describe("contagem até o evento", () => {
  it("aponta para sábado, 26 de dezembro de 2026, às 19h de Brasília", () => {
    expect(EVENT_AT).toBe("2026-12-26T19:00:00-03:00");
    expect(new Date(EVENT_AT).toISOString()).toBe("2026-12-26T22:00:00.000Z");
    expect(new Date(EVENT_AT).getUTCDay()).toBe(6);
  });

  it("separa dias, horas, minutos e segundos", () => {
    expect(at("2026-12-24T17:58:57-03:00")).toEqual({
      days: 2,
      hours: 1,
      minutes: 1,
      seconds: 3,
      finished: false,
    });
  });

  it("zera os dias quando faltam só horas", () => {
    expect(at("2026-12-26T14:30:00-03:00")).toMatchObject({ days: 0, hours: 4, minutes: 30, seconds: 0 });
  });

  it("só termina no instante exato e não fica negativa", () => {
    const target = Date.parse(EVENT_AT);
    expect(secondsUntil(target - 1)).toBe(1);
    expect(toCountdown(secondsUntil(target)).finished).toBe(true);
    expect(secondsUntil(target + 86400000)).toBe(0);
  });

  it("formata sempre em DD:HH:MM:SS", () => {
    expect(formatCountdown(at("2026-12-25T14:40:15-03:00"))).toBe("01:04:19:45");
    expect(formatCountdown(at("2026-12-26T18:59:59-03:00"))).toBe("00:00:00:01");
    expect(formatCountdown(at(EVENT_AT))).toBe("00:00:00:00");
  });

  it("descreve o tempo com singular e plural", () => {
    expect(describeCountdown(toCountdown(86400 + 3600 + 120))).toBe("Tempo até o evento: 1 dia, 1 hora, 2 minutos");
    expect(describeCountdown(toCountdown(7260))).toBe("Tempo até o evento: 2 horas, 1 minuto");
  });
});
