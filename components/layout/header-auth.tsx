"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { NotificationBell } from "./notification-bell";
import { UserMenu } from "./user-menu";
import { SearchDialog } from "./search-dialog";
import { MobileNavDrawer } from "./mobile-nav";
import { buttonClasses } from "@/components/ui/button";

type SessionPayload = {
  user: { displayName: string; email: string; avatarUrl: string | null } | null;
  notifications: Array<{
    id: string;
    title: string;
    body: string | null;
    url: string | null;
    readAt: string | null;
    createdAt: string;
  }>;
  unread: number;
  pushEnabled: boolean;
  isAdmin: boolean;
};

export function HeaderAuth() {
  const [session, setSession] = useState<SessionPayload | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SessionPayload | null) => {
        if (active) setSession(data);
      })
      .catch(() => {
        if (active) {
          setSession({ user: null, notifications: [], unread: 0, pushEnabled: false, isAdmin: false });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const user = session?.user ?? null;

  return (
    <div className="ml-auto flex shrink-0 items-center gap-1.5">
      <SearchDialog triggerClassName="h-9 justify-center px-2.5 xl:w-52 xl:justify-start 2xl:w-56" />
      <NotificationBell
        initialItems={session?.notifications ?? []}
        initialUnread={session?.unread ?? 0}
        authenticated={Boolean(user)}
        pushEnabled={Boolean(session?.pushEnabled)}
      />
      <Link
        href="/favorites"
        className="hidden h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink sm:flex lg:hidden"
        aria-label="My Favorites"
        title="My Favorites"
      >
        <Star className="h-[18px] w-[18px]" />
      </Link>

      {user ? (
        <UserMenu
          displayName={user.displayName}
          email={user.email}
          avatarUrl={user.avatarUrl}
          isAdmin={Boolean(session?.isAdmin)}
          unread={session?.unread ?? 0}
        />
      ) : (
        <div className="hidden shrink-0 items-center gap-1.5 md:flex" aria-busy={session === null}>
          <Link href="/login" className={buttonClasses("ghost", "sm")}>
            Sign in
          </Link>
          <Link href="/register" className={buttonClasses("primary", "sm")}>
            Create account
          </Link>
        </div>
      )}

      <MobileNavDrawer authenticated={Boolean(user)} />
    </div>
  );
}
