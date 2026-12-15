"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  title: string;
  body: string | null;
  url: string | null;
  readAt: Date | string | null;
  createdAt: Date | string;
};

export function NotificationBell({
  initialItems,
  initialUnread,
  authenticated,
  pushEnabled = false,
}: {
  initialItems: Item[];
  initialUnread: number;
  authenticated: boolean;
  pushEnabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>(initialItems);
  const [unread, setUnread] = useState(initialUnread);
  const [pending, setPending] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const seenIdsRef = useRef<Set<string>>(new Set(initialItems.map((item) => item.id)));
  const router = useRouter();

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { items: Item[]; unread: number };
        if (!active) return;

        const newlyArrived = data.items.filter(
          (item) => !item.readAt && !seenIdsRef.current.has(item.id),
        );
        for (const item of data.items) seenIdsRef.current.add(item.id);

        if (
          newlyArrived.length > 0 &&
          pushEnabled &&
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          let localAllowed = true;
          try {
            localAllowed = localStorage.getItem("cs2hub:browser-notify") !== "0";
          } catch {
            localAllowed = true;
          }
          if (localAllowed) {
            const firstNew = newlyArrived[0];
            if ("serviceWorker" in navigator) {
              navigator.serviceWorker.ready
                .then((reg) =>
                  reg.showNotification(firstNew.title, {
                    body: firstNew.body ?? undefined,
                    icon: "/icons/icon-192.png",
                    data: { url: firstNew.url ?? "/notifications" },
                  }),
                )
                .catch(() => undefined);
            } else {
              new Notification(firstNew.title, { body: firstNew.body ?? undefined });
            }
          }
        }

        setItems(data.items);
        setUnread(data.unread);
      } catch {
        // silent; polling resumes next interval
      }
    }, 60_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [authenticated, pushEnabled]);

  if (!authenticated) {
    return (
      <Link
        href="/login?next=/notifications"
        className="hidden h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink sm:flex"
        aria-label="Notifications — sign in"
        title="Sign in for notifications"
      >
        <Bell className="h-[18px] w-[18px]" />
      </Link>
    );
  }

  async function markAll() {
    setPending(true);
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read-all" }),
      });
      setItems((current) => current.map((item) => ({ ...item, readAt: new Date().toISOString() })));
      setUnread(0);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  async function markOne(item: Item) {
    if (item.readAt) return;
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read", id: item.id }),
    }).catch(() => undefined);
    setItems((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry)),
    );
    setUnread((value) => Math.max(0, value - 1));
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-live px-1 text-[9px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[min(92vw,22rem)] overflow-hidden rounded-xl border border-line bg-bg shadow-2xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-display text-sm font-semibold uppercase tracking-wide">Notifications</p>
            <button
              type="button"
              onClick={markAll}
              disabled={pending || unread === 0}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted transition-colors hover:text-accent disabled:opacity-50"
            >
              {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCheck className="h-3 w-3" />}
              Mark all read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <p className="px-4 py-8 text-center text-xs text-muted">
                No notifications yet. Favorite a team or match to get real match alerts.
              </p>
            )}
            {items.map((item) => (
              <Link
                key={item.id}
                href={item.url ?? "/matches"}
                onClick={() => {
                  void markOne(item);
                  setOpen(false);
                }}
                className={cn(
                  "block border-b border-line/50 px-4 py-3 transition-colors last:border-0 hover:bg-elevated/60",
                  !item.readAt && "bg-accent-muted/30",
                )}
              >
                <div className="flex items-start gap-2">
                  {!item.readAt && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
                  <div className={cn("min-w-0", item.readAt && "pl-3.5")}>
                    <p className="text-xs font-semibold leading-snug">{item.title}</p>
                    {item.body && <p className="mt-0.5 truncate text-[10px] text-muted">{item.body}</p>}
                    <p className="mt-1 text-[9px] uppercase tracking-wider text-muted">
                      {formatRelative(item.createdAt)}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line bg-surface/60 px-4 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-accent hover:bg-elevated"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
