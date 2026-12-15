import Link from "next/link";
import { Bell, BellOff, ExternalLink, Settings2 } from "lucide-react";
import { BrowserNotificationsToggle } from "@/components/notifications/browser-notifications-toggle";
import { MarkAllRead } from "@/components/notifications/mark-all-read";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications, getUnreadNotificationCount } from "@/lib/queries";
import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <div className="container-page py-10">
        <PageHeader eyebrow="Your account" title="Notifications" description="Real match alerts for the teams and matches you follow." />
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="Sign in to view notifications"
          description="Notifications are generated only from real provider status changes for teams or matches you saved."
          action={
            <Link href="/login?next=/notifications" className={buttonClasses("primary", "md")}>
              Sign in
            </Link>
          }
        />
      </div>
    );
  }

  const [items, unread] = await Promise.all([
    getNotifications(user.id, 60).catch(() => []),
    getUnreadNotificationCount(user.id).catch(() => 0),
  ]);

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Your account"
        title="Notifications"
        description={`${unread} unread of ${items.length} stored alerts. Alerts are created when a followed match goes live or completes â€” never scheduled or simulated.`}
        actions={
          <>
            <Link href="/profile#settings" className={buttonClasses("secondary", "md")}>
              <Settings2 className="h-4 w-4" /> Preferences
            </Link>
            <MarkAllRead disabled={unread === 0} />
          </>
        }
      />

      <div className="mb-6">
        <BrowserNotificationsToggle />
      </div>

      {items.length > 0 ? (
        <div className="card divide-y divide-line/50 overflow-hidden">
          {items.map((item) => (
            <div
              key={item.id}
              className={cn("flex items-start gap-3 px-4 py-4 transition-colors sm:px-5", !item.readAt && "bg-accent-muted/20")}
            >
              <span
                className={cn(
                  "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
                  !item.readAt ? "border-accent/40 bg-accent-muted text-accent" : "border-line bg-elevated text-muted",
                )}
              >
                <Bell className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold leading-snug">{item.title}</p>
                  <Badge tone={item.type === "match_start" ? "live" : "muted"}>
                    {item.type === "match_start" ? "Live" : item.type === "match_result" ? "Result" : item.type}
                  </Badge>
                  {!item.readAt && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="Unread" />}
                </div>
                {item.body && <p className="mt-1 text-xs text-muted">{item.body}</p>}
                <p className="mt-1.5 text-[10px] uppercase tracking-wider text-muted">
                  {formatRelative(item.createdAt)} Â· {formatDateTime(item.createdAt)}
                </p>
              </div>
              {item.url && (
                <Link
                  href={item.url}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-line px-2.5 text-[10px] font-semibold text-muted hover:border-accent/40 hover:text-accent"
                >
                  Open <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<BellOff className="h-5 w-5" />}
          title="No notifications yet"
          description="Favorite a team or a specific match. When a provider reports that the match goes live or finishes, an alert appears here."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/favorites" className={buttonClasses("secondary", "sm")}>
                Manage favorites
              </Link>
              <Link href="/matches" className={buttonClasses("primary", "sm")}>
                Find a match
              </Link>
            </div>
          }
        />
      )}

      <p className="mt-6 max-w-3xl text-[11px] leading-relaxed text-muted">
        Notification delivery is in-app by default, with optional browser/PWA notifications when permission is
        granted and Web push is enabled in your preferences. Email delivery requires RESEND_API_KEY on the
        server. Alerts are deduplicated per match and status, so repeated provider polling cannot create duplicates.
      </p>
    </div>
  );
}

