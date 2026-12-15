"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, WifiOff } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function PwaRegister() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      const register = () =>
        navigator.serviceWorker.register("/sw.js").catch((error) => {
          console.warn("Service worker registration failed", error);
        });
      if (document.readyState === "complete") register();
      else window.addEventListener("load", register, { once: true });
    }
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed left-1/2 top-20 z-[60] -translate-x-1/2 rounded-lg border border-amber-500/40 bg-[#1a1608] px-4 py-2 text-xs font-medium text-amber-300 shadow-lg"
    >
      <WifiOff className="mr-2 inline h-3.5 w-3.5" />
      You are offline. Cached pages remain available; live scores will resume when you reconnect.
    </div>
  );
}

export function InstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const router = useRouter();

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem("cs2hub:install-dismissed") === "1");
    } catch {
      setDismissed(false);
    }
    const handler = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    const installed = () => setPromptEvent(null);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  if (dismissed || !promptEvent) return null;

  return (
    <div className="fixed bottom-20 left-4 z-[60] max-w-xs rounded-xl border border-line bg-bg p-4 shadow-2xl md:bottom-6">
      <p className="font-display text-sm font-semibold uppercase tracking-wide">Install CS2 HUB</p>
      <p className="mt-1 text-xs text-muted">
        Add the app to your home screen for instant access and offline match pages.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={async () => {
            await promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice.outcome === "accepted") {
              setPromptEvent(null);
              router.refresh();
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-[#0B0E13]"
        >
          <Download className="h-3.5 w-3.5" /> Install
        </button>
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem("cs2hub:install-dismissed", "1");
            } catch {
              // ignore storage failures
            }
          }}
          className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-muted hover:text-ink"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
