export const EVENT_AT = "2026-12-26T19:00:00-03:00";

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  finished: boolean;
}

export function secondsUntil(now: number, target: string = EVENT_AT): number {
  return Math.max(0, Math.ceil((Date.parse(target) - now) / 1000));
}

export function toCountdown(total: number): Countdown {
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
    finished: total === 0,
  };
}

export function formatCountdown({ days, hours, minutes, seconds }: Countdown): string {
  return [days, hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

export function describeCountdown({ days, hours, minutes }: Countdown): string {
  const plural = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;
  const parts = [plural(hours, "hora", "horas"), plural(minutes, "minuto", "minutos")];
  if (days > 0) parts.unshift(plural(days, "dia", "dias"));
  return `Tempo até o evento: ${parts.join(", ")}`;
}
