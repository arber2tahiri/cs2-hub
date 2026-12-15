import Link from "next/link";
import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-display text-7xl font-extrabold tabular-nums text-line">404</p>
      <span className="mt-2 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface text-accent">
        <Compass className="h-5 w-5" />
      </span>
      <h1 className="mt-4 font-display text-3xl font-bold uppercase tracking-wide">Page not found</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        That route does not exist, or the team, player, match or article has been removed from the current
        snapshot.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className={buttonClasses("primary", "md")}>
          Back home
        </Link>
        <Link href="/search" className={buttonClasses("secondary", "md")}>
          Search the database
        </Link>
        <Link href="/matches" className={buttonClasses("ghost", "md")}>
          Matches
        </Link>
      </div>
    </div>
  );
}
