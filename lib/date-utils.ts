import type { Country } from "./types";

export function addCalendarDays(baseIso: string, days: number) {
  const date = new Date(baseIso);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

export function addBusinessDays(baseIso: string, days: number, country?: Country) {
  const workingDays = new Set(country?.workingDays ?? [1, 2, 3, 4, 5]);
  const date = new Date(baseIso);
  let remaining = days;

  while (remaining > 0) {
    date.setDate(date.getDate() + 1);
    if (workingDays.has(date.getDay())) {
      remaining -= 1;
    }
  }

  return date.toISOString();
}

export function formatShortDate(isoDate: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(isoDate));
}

export function daysUntil(isoDate: string, base = new Date("2026-07-16T09:00:00+08:00")) {
  const target = new Date(isoDate).getTime();
  const diff = target - base.getTime();
  return Math.ceil(diff / 86_400_000);
}
