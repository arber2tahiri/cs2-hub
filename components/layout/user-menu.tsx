"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  LogOut,
  Settings,
  Shield,
  Star,
  UserRound,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { PlayerAvatar } from "@/components/ui/entity-image";
import { cn } from "@/lib/utils";

export function UserMenu({
  displayName,
  email,
  avatarUrl,
  isAdmin,
  unread,
}: {
  displayName: string;
  email: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  unread: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-lg border border-line bg-surface/60 p-1 pr-2 transition-colors hover:border-accent/40"
        aria-label="Account menu"
        aria-expanded={open}
      >
        <PlayerAvatar src={avatarUrl} name={displayName} size={28} />
        <span className="hidden max-w-[7rem] truncate text-xs font-semibold lg:inline">{displayName}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-muted transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-xl border border-line bg-bg shadow-2xl">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="truncate text-[11px] text-muted">{email}</p>
          </div>
          <div className="p-1.5">
            <MenuLink href="/profile" icon={<UserRound className="h-4 w-4" />} onClick={() => setOpen(false)}>
              Profile
            </MenuLink>
            <MenuLink href="/favorites" icon={<Star className="h-4 w-4" />} onClick={() => setOpen(false)}>
              Favorites
            </MenuLink>
            <MenuLink href="/notifications" icon={<Bell className="h-4 w-4" />} onClick={() => setOpen(false)}>
              Notifications
              {unread > 0 && (
                <span className="ml-auto rounded bg-live px-1.5 py-0.5 text-[9px] font-bold text-white">{unread}</span>
              )}
            </MenuLink>
            <MenuLink href="/profile#settings" icon={<Settings className="h-4 w-4" />} onClick={() => setOpen(false)}>
              Settings
            </MenuLink>
            {isAdmin && (
              <MenuLink href="/admin" icon={<Shield className="h-4 w-4" />} onClick={() => setOpen(false)}>
                Admin console
              </MenuLink>
            )}
          </div>
          <form action={logoutAction} className="border-t border-line p-1.5">
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  icon,
  children,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink/80 transition-colors hover:bg-elevated hover:text-ink"
    >
      {icon}
      {children}
    </Link>
  );
}
