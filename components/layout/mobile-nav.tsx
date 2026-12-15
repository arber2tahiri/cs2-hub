"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Home,
  Menu,
  Newspaper,
  Swords,
  Star,
  Trophy,
  UserRound,
  Users,
  X,
  LogIn,
  type LucideIcon,
} from "lucide-react";
import { NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  "/": Home,
  "/matches": Swords,
  "/calendar": CalendarDays,
  "/tournaments": Trophy,
  "/teams": Users,
  "/players": UserRound,
  "/rankings": Trophy,
  "/news": Newspaper,
  "/favorites": Star,
};

const bottomItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/matches", label: "Matches", icon: Swords },
  { href: "/rankings", label: "Rankings", icon: Trophy },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/favorites", label: "Saved", icon: Star },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-bg/95 backdrop-blur-md lg:hidden"
      aria-label="Mobile primary"
    >
      {bottomItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-0.5 py-2 text-[9px] font-semibold transition-colors",
              active ? "text-accent" : "text-muted hover:text-ink",
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-[18px] w-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNavDrawer({ authenticated }: { authenticated: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>

      {/* Drawer for the remaining routes */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-ink"
          aria-label="Open menu"
          aria-expanded={open}
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-[82vw] max-w-sm flex-col border-l border-line bg-bg">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <span className="font-display text-lg font-bold uppercase tracking-wide">
                CS2<span className="text-accent"> HUB</span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1.5 text-muted hover:bg-elevated hover:text-ink"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3" aria-label="Mobile menu">
              {NAV_ITEMS.map((item) => {
                const Icon = icons[item.href] ?? Home;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active ? "bg-accent-muted text-accent" : "text-ink/80 hover:bg-elevated hover:text-ink",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              <div className="my-3 h-px bg-line" />
              {authenticated ? (
                <>
                  <Link
                    href="/profile"
                    className="mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink/80 hover:bg-elevated hover:text-ink"
                  >
                    <UserRound className="h-4 w-4" /> Profile
                  </Link>
                  <Link
                    href="/notifications"
                    className="mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink/80 hover:bg-elevated hover:text-ink"
                  >
                    <CalendarDays className="h-4 w-4" /> Notifications
                  </Link>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 px-1">
                  <Link
                    href="/login"
                    className="rounded-lg border border-line px-3 py-2 text-center text-xs font-semibold text-ink hover:border-accent/40"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-lg bg-accent px-3 py-2 text-center text-xs font-bold text-[#0B0E13]"
                  >
                    Register
                  </Link>
                </div>
              )}
            </nav>
            <div className="border-t border-line px-5 py-3 text-[10px] text-muted">
              <LogIn className="mr-1 inline h-3 w-3" />
              {authenticated ? "You are signed in" : "Join to follow your teams"}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function MobileNav({ authenticated }: { authenticated: boolean }) {
  return (
    <>
      <MobileBottomNav />
      <MobileNavDrawer authenticated={authenticated} />
    </>
  );
}
