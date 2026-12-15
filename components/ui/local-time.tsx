"use client";

import { useEffect, useState } from "react";
import {
  formatDate,
  formatDateTime,
  formatMatchDay,
  formatRelative,
  formatTime,
} from "@/lib/format";

export type LocalTimeMode = "datetime" | "date" | "time" | "matchday" | "relative";

function formatUtcFallback(
  value: Date | string | number | null | undefined,
  mode: LocalTimeMode,
  fallback: string,
): string {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  if (mode === "time") {
    return `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")} UTC`;
  }
  if (mode === "date") {
    return date.toISOString().slice(0, 10);
  }
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function formatLocalValue(
  value: Date | string | number | null | undefined,
  mode: LocalTimeMode,
  fallback: string,
): string {
  if (!value) return fallback;
  const normalized = typeof value === "number" ? new Date(value) : value;
  switch (mode) {
    case "date":
      return formatDate(normalized);
    case "time":
      return formatTime(normalized);
    case "matchday":
      return formatMatchDay(normalized);
    case "relative":
      return formatRelative(normalized) || fallback;
    case "datetime":
    default:
      return formatDateTime(normalized);
  }
}

/**
 * Formats timestamps in the visitor's browser timezone after mount,
 * avoiding SSR/client timezone mismatches.
 */
export function LocalTime({
  value,
  mode = "datetime",
  fallback = "TBD",
  className,
}: {
  value: Date | string | number | null | undefined;
  mode?: LocalTimeMode;
  fallback?: string;
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const text = mounted
    ? formatLocalValue(value, mode, fallback)
    : formatUtcFallback(value, mode, fallback);

  return (
    <time
      dateTime={value ? new Date(value).toISOString() : undefined}
      suppressHydrationWarning
      className={className}
    >
      {text}
    </time>
  );
}
