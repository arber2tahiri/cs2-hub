import Link from "next/link";
import type { Metadata } from "next";

import {
  BellRing,
  CalendarDays,
  KeyRound,
  LogIn,
  Mail,
  ShieldCheck,
  Star,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  DeleteAccountForm,
  NotificationPreferencesForm,
  PasswordForm,
  ProfileForm,
} from "@/components/account/account-forms";
import { PlayerAvatar } from "@/components/ui/entity-image";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavorites, getNotificationPreferences, getUnreadNotificationCount } from "@/lib/queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <div className="container-page py-10">
        <PageHeader
          eyebrow="Your account"
          title="Profile"
          description="Manage your profile, password and notification preferences."
        />
        <EmptyState
          icon={<LogIn className="h-5 w-5" />}
          title="Sign in to manage your account"
          description="Your profile stores favorites and notification preferences. It is only created when you sign up."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/login?next=/profile" className={buttonClasses("primary", "md")}>
                Sign in
              </Link>
              <Link href="/register?next=/profile" className={buttonClasses("secondary", "md")}>
                Create account
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const [prefs, favorites, unread] = await Promise.all([
    getNotificationPreferences(user.id).catch(() => null),
    getFavorites(user.id).catch(() => ({ teams: [], players: [], tournaments: [], matches: [] })),
    getUnreadNotificationCount(user.id).catch(() => 0),
  ]);

  const favoriteCount =
    favorites.teams.length + favorites.players.length + favorites.tournaments.length + favorites.matches.length;

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Your account"
        title="Profile"
        description="Your account, security and alert preferences. No data leaves this app except the e-mail address you provide."
        actions={
          <Link href="/favorites" className={buttonClasses("secondary", "md")}>
            <Star className="h-4 w-4" /> Favorites
          </Link>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <aside className="space-y-4">
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <PlayerAvatar src={user.avatarUrl} name={user.displayName} size={56} />
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-bold uppercase tracking-wide">
                  {user.displayName}
                </p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 border-t border-line/60 pt-4 text-xs">
              <Row icon={<Mail className="h-3.5 w-3.5" />} label="E-mail" value={user.email} />
              <Row
                icon={<CalendarDays className="h-3.5 w-3.5" />}
                label="Member since"
                value={formatDate(user.createdAt)}
              />
              <Row icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Role" value={user.role} />
              <Row icon={<Star className="h-3.5 w-3.5" />} label="Favorites" value={String(favoriteCount)} />
              <Row
                icon={<BellRing className="h-3.5 w-3.5" />}
                label="Unread alerts"
                value={String(unread)}
              />
            </dl>
            <Link
              href="/notifications"
              className="mt-4 inline-flex text-[11px] font-semibold text-accent hover:text-accent-hover"
            >
              Open notification feed â†’
            </Link>
          </section>

          <section className="card border-red-500/20 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-red-300">
              <Trash2 className="h-4 w-4" /> Danger zone
            </h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Deleting your account removes your profile, favorites, sessions and notification preferences.
              This action cannot be undone.
            </p>
            <div className="mt-3">
              <DeleteAccountForm />
            </div>
          </section>
        </aside>

        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <UserRound className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Public profile</h2>
            </div>
            <ProfileForm displayName={user.displayName} avatarUrl={user.avatarUrl} />
          </section>

          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Password</h2>
            </div>
            <PasswordForm />
          </section>

          <section id="settings" className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <BellRing className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold uppercase tracking-wide">
                Notification preferences
              </h2>
            </div>
            {prefs ? (
              <NotificationPreferencesForm prefs={prefs} />
            ) : (
              <p className="text-xs text-muted">
                Preferences could not be loaded. Refresh the page to try again.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="inline-flex items-center gap-1.5 text-muted">
        {icon} {label}
      </dt>
      <dd className="truncate text-right font-medium text-ink/85">{value}</dd>
    </div>
  );
}


