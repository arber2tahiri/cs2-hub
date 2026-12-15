import Link from "next/link";
import { Crosshair } from "lucide-react";
import { SITE } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" aria-label={`${SITE.name} home`} className={cn("group flex items-center gap-2.5", className)}>
      <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-accent text-[#0B0E13] shadow-[0_0_26px_rgba(240,185,11,0.35)]">
        <Crosshair className="h-5 w-5" strokeWidth={2.4} />
        <span className="absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/30" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-bold uppercase tracking-[0.08em] text-ink">
          CS2<span className="text-accent"> HUB</span>
        </span>
        {!compact && (
          <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.28em] text-muted">
            Counter-Strike Intelligence
          </span>
        )}
      </span>
    </Link>
  );
}
