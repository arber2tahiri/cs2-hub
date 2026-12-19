/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { cn, countryFlag, initials } from "@/lib/utils";

/**
 * Renders a locally cached or provider-supplied image with a graceful
 * monogram fallback. Never shows a broken image icon.
 */
export function EntityImage({
  src,
  alt,
  fallback,
  size = 40,
  className,
  imgClassName,
  rounded = "md",
  padded = false,
  priority = false,
}: {
  src?: string | null;
  alt: string;
  fallback?: string;
  size?: number;
  className?: string;
  imgClassName?: string;
  rounded?: "md" | "full" | "lg";
  padded?: boolean;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const radius = rounded === "full" ? "rounded-full" : rounded === "lg" ? "rounded-lg" : "rounded-md";
  const text = fallback ?? alt;

  if (!src || failed) {
    return (
      <span
        aria-label={alt}
        className={cn(
          "flex shrink-0 items-center justify-center border border-line bg-elevated font-display font-bold uppercase text-muted",
          radius,
          className,
        )}
        style={{ width: size, height: size, fontSize: Math.max(10, size * 0.32) }}
      >
        {initials(text) || "?"}
      </span>
    );
  }

  return (
    <span
      className={cn("flex shrink-0 items-center justify-center overflow-hidden", radius, className)}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        onError={() => setFailed(true)}
        className={cn("h-full w-full object-contain", padded && "p-1", imgClassName)}
      />
    </span>
  );
}

export function PlayerAvatar({
  src,
  name,
  size = 40,
  className,
  priority = false,
}: {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <EntityImage
      src={src}
      alt={name}
      fallback={name}
      size={size}
      rounded="full"
      priority={priority}
      className={cn("border-line bg-elevated", className)}
      imgClassName="object-cover"
    />
  );
}

export function CountryCode({ code, name }: { code?: string | null; name?: string | null }) {
  if (!code && !name) return null;
  const value = (code ?? "").toUpperCase() || name?.slice(0, 2).toUpperCase() || "";
  const flag = countryFlag(code);

  return (
    <span
      title={name ?? value}
      className="inline-flex h-5 items-center gap-1 rounded border border-line bg-surface px-1.5 text-[10px] font-bold tracking-wider text-muted"
    >
      {flag && <span className="text-[13px] leading-none" aria-hidden>{flag}</span>}
      <span>{value}</span>
    </span>
  );
}
