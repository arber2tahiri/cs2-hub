"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";

/**
 * Ensures live match status badges and live scores are never presented
 * as current when the visitor's device is offline.
 */
export function OfflineAwareStatusBadge({ status }: { status: string }) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!online && status === "live") {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
        <WifiOff className="h-2.5 w-2.5" /> Cached
      </span>
    );
  }

  return <StatusBadge status={status} />;
}

export function OfflineAwareScore({
  status,
  score,
}: {
  status: string;
  score: number | null;
}) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!online && status === "live") {
    return <span title="Live scores are hidden while offline">—</span>;
  }

  return <>{score ?? "–"}</>;
}
