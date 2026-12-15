"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error", error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-300">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <h1 className="mt-5 font-display text-3xl font-bold uppercase tracking-wide">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        This page could not be rendered. The error was logged. If the database is still starting, wait a moment
        and retry.
      </p>
      {error.digest && <p className="mt-2 text-[10px] uppercase tracking-wider text-muted">Ref: {error.digest}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className={buttonClasses("primary", "md")}>
          <RotateCcw className="h-4 w-4" /> Retry
        </button>
        <Link href="/" className={buttonClasses("secondary", "md")}>
          Back home
        </Link>
      </div>
    </div>
  );
}
