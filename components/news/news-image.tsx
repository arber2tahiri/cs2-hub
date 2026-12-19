"use client";

import { useState } from "react";
import { Crosshair } from "lucide-react";
import { cn } from "@/lib/utils";

/** External headline image with a clean branded fallback when a publisher blocks hotlinking. */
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
          "relative flex h-full w-full items-center justify-center overflow-hidden bg-[#10141b]",
          className,
        )}
      >
        <span
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "linear-gradient(rgba(37,44,55,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(37,44,55,0.45) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
          aria-hidden
        />
        <span className="relative flex flex-col items-center gap-2 text-center">
          <Crosshair className="h-6 w-6 text-accent/60" strokeWidth={1.6} />
          <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-muted/70">
            Publisher image unavailable
          </span>
        </span>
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
      className={cn("h-full w-full object-cover transition duration-500", className)}
    />
  );
}
