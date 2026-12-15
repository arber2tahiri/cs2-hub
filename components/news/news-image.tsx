"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** External headline image with a branded fallback when the publisher blocks hotlinking. */
export function NewsImage({
  src,
  className,
  alt = "",
}: {
  src: string | null;
  className?: string;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(240,185,11,0.18),transparent_60%)]",
          className,
        )}
      >
        <span className="font-display text-3xl font-bold uppercase tracking-widest text-line">CS2</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("h-full w-full object-cover opacity-85 transition duration-300", className)}
    />
  );
}
