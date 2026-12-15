import Link from "next/link";
import type { Metadata } from "next";

export const revalidate = 60;
import { WifiOff } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-accent">
        <WifiOff className="h-6 w-6" />
      </span>
      <h1 className="mt-5 font-display text-3xl font-bold uppercase tracking-wide">You are offline</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        Cached pages remain available. Live scores and fresh data resume automatically when your connection
        returns. Match pages you visited recently are served from the offline cache.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className={buttonClasses("primary", "md")}>
          Try home page
        </Link>
        <Link href="/matches" className={buttonClasses("secondary", "md")}>
          Open matches
        </Link>
      </div>
    </div>
  );
}

