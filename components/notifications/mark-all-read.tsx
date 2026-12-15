"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function MarkAllRead({ disabled }: { disabled: boolean }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function markAll() {
    setPending(true);
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read-all" }),
      });
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={markAll}
      disabled={disabled || pending}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-elevated px-3 text-xs font-semibold text-muted transition-colors hover:border-accent/40 hover:text-ink disabled:opacity-50",
      )}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
      Mark all read
    </button>
  );
}
