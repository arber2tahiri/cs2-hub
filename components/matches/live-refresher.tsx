"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Radio, WifiOff } from "lucide-react";

/**
 * Refreshes server-rendered live data while a match is in progress.
 * Polling stops automatically when the tab is hidden or offline.
 */
export function LiveRefresher({ active, interval = 20_000 }: { active: boolean; interval?: number }) {
  const router = useRouter();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const syncOnline = () => setOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const tick = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        router.refresh();
      }
    };
    const timer = setInterval(tick, interval);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
    };
  }, [active, interval, router]);

  if (!active) return null;

  if (offline) {
    return (
      <div
        role="status"
        className="mb-4 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-[#1a1608] px-4 py-2.5 text-xs font-medium text-amber-300"
      >
        <WifiOff className="h-4 w-4 shrink-0" />
        <span>
          Device is offline — live score polling is paused and the score shown below may not be current.
        </span>
      </div>
    );
  }

  return (
    <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-live/30 bg-live/10 px-4 py-2 text-[11px] font-medium text-ink/85">
      <span className="inline-flex items-center gap-2">
        <span className="h-2 w-2 animate-pulse-live rounded-full bg-live" />
        Live match center · auto-refreshing every {Math.round(interval / 1000)}s
      </span>
      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted">
        <Radio className="h-3 w-3 text-live" /> Controlled polling
      </span>
    </div>
  );
}
