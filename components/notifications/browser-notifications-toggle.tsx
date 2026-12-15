"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, CheckCircle2 } from "lucide-react";

const STORAGE_KEY = "cs2hub:browser-notify";

export function BrowserNotificationsToggle() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const ok = typeof window !== "undefined" && "Notification" in window;
    setSupported(ok);
    if (!ok) return;
    setPermission(Notification.permission);
    try {
      setEnabled(
        Notification.permission === "granted" &&
          localStorage.getItem(STORAGE_KEY) !== "0",
      );
    } catch {
      setEnabled(Notification.permission === "granted");
    }
  }, []);

  async function requestPermission() {
    if (!supported) return;
    setMessage(null);
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      setEnabled(true);
      try {
        localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // ignore storage errors
      }
      setMessage("Browser alerts enabled on this device.");
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.ready
          .then((reg) =>
            reg.showNotification("CS2 HUB notifications enabled", {
              body: "You will receive alerts for your followed teams and matches.",
              icon: "/icons/icon-192.png",
              data: { url: "/notifications" },
            }),
          )
          .catch(() => undefined);
      }
    } else if (result === "denied") {
      setEnabled(false);
      setMessage("Permission denied in browser settings.");
    }
  }

  function disableLocal() {
    setEnabled(false);
    try {
      localStorage.setItem(STORAGE_KEY, "0");
    } catch {
      // ignore storage errors
    }
    setMessage("Browser alerts paused on this device.");
  }

  if (!supported) {
    return (
      <div className="rounded-lg border border-line/60 bg-surface/30 p-3 text-xs text-muted">
        Browser notifications are not supported in this browser. In-app alerts remain active.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line/60 bg-surface/30 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="flex items-center gap-2 text-sm font-medium">
          {enabled ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <Bell className="h-4 w-4 text-accent" />
          )}
          PWA browser notifications
        </p>
        <p className="mt-0.5 text-[11px] text-muted">
          {permission === "denied"
            ? "Notifications are blocked in your browser site settings."
            : enabled
              ? "Active on this device when permission is granted and Web push preference is on."
              : "Opt in to receive desktop/mobile alerts for followed matches when the app is open."}
        </p>
        {message && <p className="mt-1 text-[11px] text-accent">{message}</p>}
      </div>
      <div className="shrink-0">
        {enabled ? (
          <button
            type="button"
            onClick={disableLocal}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-muted transition-colors hover:text-ink"
          >
            <BellOff className="h-3.5 w-3.5" /> Pause on device
          </button>
        ) : (
          <button
            type="button"
            onClick={requestPermission}
            disabled={permission === "denied"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-bold text-[#0B0E13] transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <Bell className="h-3.5 w-3.5" />
            {permission === "denied" ? "Blocked by browser" : "Enable browser alerts"}
          </button>
        )}
      </div>
    </div>
  );
}
