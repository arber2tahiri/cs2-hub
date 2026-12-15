"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  type,
  id,
  initialFavorited,
  authenticated,
  className,
  label = "favorite",
}: {
  type: "team" | "player" | "tournament" | "match";
  id: string;
  initialFavorited: boolean;
  authenticated: boolean;
  className?: string;
  label?: string;
}) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function toggle() {
    if (!authenticated) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    startTransition(async () => {
      const previous = favorited;
      setFavorited(!previous);
      try {
        const res = await fetch("/api/favorites/toggle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, id }),
        });
        if (!res.ok) throw new Error("failed");
        const data = (await res.json()) as { favorited?: boolean };
        if (typeof data.favorited === "boolean") setFavorited(data.favorited);
        router.refresh();
      } catch {
        setFavorited(previous);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={favorited}
      aria-label={favorited ? `Remove from ${label}s` : `Add to ${label}s`}
      title={authenticated ? (favorited ? "Remove from favorites" : "Add to favorites") : "Sign in to save favorites"}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
        favorited
          ? "border-accent/50 bg-accent-muted text-accent"
          : "border-line bg-elevated text-muted hover:border-accent/40 hover:text-ink",
        pending && "opacity-60",
        className,
      )}
    >
      <Star className={cn("h-4 w-4", favorited && "fill-accent")} />
      {favorited ? "Favorited" : "Favorite"}
    </button>
  );
}
