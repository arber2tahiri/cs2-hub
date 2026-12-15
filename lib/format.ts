import { format, formatDistanceToNowStrict, isToday, isTomorrow } from "date-fns";

/** All event times are stored as UTC timestamptz and rendered in the visitor's locale. */
export function formatDateTime(value: Date | string | number | null | undefined): string {
  if (!value) return "TBD";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "TBD";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatDate(value: Date | string | number | null | undefined): string {
  if (!value) return "TBD";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "TBD";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export function formatTime(value: Date | string | number | null | undefined): string {
  if (!value) return "TBD";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "TBD";
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(date);
}

export function formatRelative(value: Date | string | number | null | undefined): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return formatDistanceToNowStrict(date, { addSuffix: true });
}

export function formatMatchDay(value: Date | string | null | undefined): string {
  if (!value) return "TBD";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "TBD";
  if (isToday(date)) return `Today · ${formatTime(date)}`;
  if (isTomorrow(date)) return `Tomorrow · ${formatTime(date)}`;
  return formatDateTime(date);
}

export function formatPrize(value: number | null | undefined): string {
  if (value === null || value === undefined) return "Not disclosed";
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(value % 1_000 === 0 ? 0 : 1)}K`;
  return `$${value.toLocaleString()}`;
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatRating(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(2);
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(value % 1 === 0 ? 0 : 1)}%`;
}

export function kdRatio(kills: number | null | undefined, deaths: number | null | undefined): string {
  if (!kills || !deaths) return "—";
  return (kills / deaths).toFixed(2);
}

export function toDateInput(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return format(date, "yyyy-MM-dd");
}
