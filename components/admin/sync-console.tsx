"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

type SyncResult = { job: string; ok: boolean; items: number; message?: string };

const MODES = [
  { value: "all", label: "All jobs" },
  { value: "live", label: "Live matches" },
  { value: "upcoming", label: "Upcoming" },
  { value: "recent", label: "Recent results" },
] as const;

export function SyncConsole({ configured }: { configured: boolean }) {
  const [mode, setMode] = useState<(typeof MODES)[number]["value"]>("all");
  const [pending, setPending] = useState(false);
  const [results, setResults] = useState<SyncResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function run() {
    setPending(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = (await res.json().catch(() => ({}))) as { results?: SyncResult[]; error?: string };
      if (!res.ok) {
        setError(data.error ?? `Sync failed with status ${res.status}.`);
        return;
      }
      setResults(data.results ?? []);
      router.refresh();
    } catch {
      setError("Could not reach the sync endpoint.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={mode}
          onChange={(event) => setMode(event.target.value as typeof mode)}
          className="h-10 rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          aria-label="Sync job"
        >
          {MODES.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={run}
          disabled={pending || !configured}
          className={buttonClasses("primary", "md")}
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Run sync
        </button>
        {!configured && (
          <span className="text-[11px] text-amber-300">
            PANDASCORE_API_TOKEN is not set — live sync is disabled.
          </span>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </div>
      )}

      {results && (
        <div className="divide-y divide-line/50 overflow-hidden rounded-lg border border-line">
          {results.map((result) => (
            <div key={result.job} className="flex items-center gap-3 px-3 py-2.5 text-xs">
              {result.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              )}
              <span className="w-20 font-semibold capitalize">{result.job}</span>
              <span className="tabular-nums text-muted">{result.items} items</span>
              {result.message && <span className="min-w-0 flex-1 truncate text-muted">{result.message}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
