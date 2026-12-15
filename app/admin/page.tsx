import Link from "next/link";
import type { Metadata } from "next";

import {
  Activity,
  AlertTriangle,
  Database,
  Heart,
  Newspaper,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { SyncConsole } from "@/components/admin/sync-console";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdminEmail } from "@/lib/http";
import { pandascore } from "@/lib/providers/pandascore";
import { getAdminStats } from "@/lib/queries";
import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await getCurrentUser().catch(() => null);
  const allowed = Boolean(user && (user.role === "admin" || isAdminEmail(user.email)));

  if (!allowed) {
    return (
      <div className="container-page py-10">
        <PageHeader
          eyebrow="Operations"
          title="Admin"
          description="Data synchronization and ingestion health."
        />
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Administrator access required"
          description={
            user
              ? "This account does not have the admin role. Add your e-mail to ADMIN_EMAILS in the environment, or promote the account in the users table."
              : "Sign in with an administrator account to open the sync console."
          }
          action={
            user ? (
              <Link href="/" className={buttonClasses("secondary", "sm")}>
                Back home
              </Link>
            ) : (
              <Link href="/login?next=/admin" className={buttonClasses("primary", "sm")}>
                Sign in
              </Link>
            )
          }
        />
      </div>
    );
  }

  const stats = await getAdminStats().catch(() => ({
    counts: { teams: 0, players: 0, matches: 0, tournaments: 0, news: 0, users: 0, favorites: 0 },
    logs: [],
  }));
  const configured = pandascore.isConfigured();

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Operations"
        title="Admin console"
        description="Trigger provider synchronization and audit ingestion logs. Content is only written from verified provider responses."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<Users className="h-4 w-4" />} label="Teams" value={stats.counts.teams} href="/teams" />
        <Stat icon={<Users className="h-4 w-4" />} label="Players" value={stats.counts.players} href="/players" />
        <Stat icon={<Swords className="h-4 w-4" />} label="Matches" value={stats.counts.matches} href="/matches" />
        <Stat
          icon={<Trophy className="h-4 w-4" />}
          label="Tournaments"
          value={stats.counts.tournaments}
          href="/tournaments"
        />
        <Stat icon={<Newspaper className="h-4 w-4" />} label="News" value={stats.counts.news} href="/news" />
        <Stat icon={<Users className="h-4 w-4" />} label="Users" value={stats.counts.users} />
        <Stat icon={<Heart className="h-4 w-4" />} label="Favorites" value={stats.counts.favorites} href="/favorites" />
        <Stat icon={<Database className="h-4 w-4" />} label="Sync jobs logged" value={stats.logs.length} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-accent" />
            <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Live data sync</h2>
          </div>
          <SyncConsole configured={configured} />
          <div className="mt-5 space-y-2 border-t border-line/60 pt-4 text-[11px] leading-relaxed text-muted">
            <p>
              Live scores, maps and player statistics come from PandaScore. Without a token the platform keeps
              the imported Liquipedia snapshot and labels live capabilities as unavailable.
            </p>
            <p>
              The same jobs run automatically via <code className="rounded bg-elevated px-1">/api/cron/sync</code>{" "}
              when <code className="rounded bg-elevated px-1">CRON_SECRET</code> is configured.
            </p>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold uppercase tracking-wide">
            <AlertTriangle className="h-5 w-5 text-accent" /> Provider status
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line/60 bg-surface/30 px-3 py-2.5">
              <div>
                <p className="font-semibold">PandaScore</p>
                <p className="text-[10px] text-muted">
                  Live scores Â· maps Â· player stats Â· {pandascore.capabilities.realtime}
                </p>
              </div>
              <Badge tone={configured ? "success" : "warning"}>{configured ? "Connected" : "Not configured"}</Badge>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line/60 bg-surface/30 px-3 py-2.5">
              <div>
                <p className="font-semibold">Liquipedia snapshot</p>
                <p className="text-[10px] text-muted">Teams Â· players Â· rankings Â· events Â· ticker</p>
              </div>
              <Badge tone="success">Imported</Badge>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-line/60 bg-surface/30 px-3 py-2.5">
              <div>
                <p className="font-semibold">RSS headlines</p>
                <p className="text-[10px] text-muted">Esports Insider Â· Google News</p>
              </div>
              <Badge tone="success">Imported</Badge>
            </div>
          </div>
        </section>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-xl font-semibold uppercase tracking-wide">Recent sync logs</h2>
        {stats.logs.length > 0 ? (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface/60 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                  <th className="px-4 py-2.5">Provider</th>
                  <th className="px-3 py-2.5">Job</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Items</th>
                  <th className="px-3 py-2.5">Started</th>
                  <th className="px-4 py-2.5">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/50">
                {stats.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-elevated/40">
                    <td className="px-4 py-2.5 font-medium capitalize">{log.provider}</td>
                    <td className="px-3 py-2.5 capitalize text-muted">{log.kind}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                          log.status === "success"
                            ? "bg-emerald-500/10 text-emerald-300"
                            : log.status === "error"
                              ? "bg-red-500/10 text-red-300"
                              : "bg-elevated text-muted",
                        )}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{log.items}</td>
                    <td className="px-3 py-2.5 text-xs text-muted" title={formatDateTime(log.startedAt)}>
                      {formatRelative(log.startedAt)}
                    </td>
                    <td className="max-w-[18rem] truncate px-4 py-2.5 text-xs text-muted" title={log.message ?? ""}>
                      {log.message ?? "â€”"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<Database className="h-5 w-5" />}
            title="No sync jobs recorded"
            description="Run the live sync above after configuring PANDASCORE_API_TOKEN, or seed the snapshot with npm run db:seed."
            className="py-10"
          />
        )}
      </section>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  href?: string;
}) {
  const body = (
    <div className="card card-hover flex items-center gap-3 p-3.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-accent">
        {icon}
      </span>
      <div>
        <p className="font-display text-xl font-bold tabular-nums">{value.toLocaleString()}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted">{label}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}


