import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Crosshair,
  Cpu,
  ExternalLink,
  Flag,
  Monitor,
  PackageOpen,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Swords,
  UserRound,
} from "lucide-react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { PerformanceChart } from "@/components/players/performance-chart";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CountryCode, EntityImage, PlayerAvatar } from "@/components/ui/entity-image";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds, getPlayerBySlug } from "@/lib/queries";
import { ATTRIBUTION } from "@/lib/constants";
import {
  formatDate,
  formatNumber,
  formatPercent,
  formatRating,
  formatRelative,
  kdRatio,
} from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug).catch(() => null);
  if (!player) notFound();
  return {
    title: player.nickname,
    description: `${player.nickname}${player.teamName ? ` (${player.teamName})` : ""}${
      player.country ? ` — ${player.country}` : ""
    }. Career history and verified stats on CS2 HUB.`,
  };
}

export default async function PlayerDetailPage({ params }: Props) {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug);
  if (!player) notFound();

  const user = await getCurrentUser().catch(() => null);
  const favorites = user ? await getFavoriteIds(user.id).catch(() => null) : null;

  const age = player.birthDate
    ? Math.floor((Date.now() - new Date(player.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    : null;
  const hasStats = Number(player.aggregate.maps) > 0;
  const chartPoints = player.stats.slice(0, 10).reverse().map((row) => ({
    label: row.mapName ?? "All maps",
    value: row.rating2,
    detail: `${row.opponentName ?? "TBD"} · ${formatRating(row.rating2)} rating`,
  }));

  const metrics = [
    { label: "Rating", value: formatRating(player.aggregate.avgRating), highlight: true },
    { label: "K/D", value: kdRatio(player.aggregate.kills, player.aggregate.deaths) },
    { label: "HS%", value: formatPercent(player.aggregate.avgHs) },
    { label: "ADR", value: formatNumber(player.aggregate.avgAdr, 1) },
    { label: "Kills", value: formatNumber(player.aggregate.kills) },
    { label: "Deaths", value: formatNumber(player.aggregate.deaths) },
    { label: "Assists", value: formatNumber(player.aggregate.assists) },
    { label: "Maps", value: formatNumber(player.aggregate.maps) },
  ];

  return (
    <div className="container-page py-8">
      <Link
        href="/players"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> All players
      </Link>

      <section className="relative overflow-hidden rounded-xl border border-line/80 bg-card/90 shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-accent-sheen opacity-60" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px hairline-accent" aria-hidden />
        <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <PlayerAvatar
            src={player.avatarUrl}
            name={player.nickname}
            size={120}
            priority
            className="ring-2 ring-line group-hover:ring-accent/40"
          />

          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {player.role && <Badge tone="accent">{player.role}</Badge>}
              <CountryCode code={player.countryCode} name={player.country} />
              {player.teamRank !== null && player.teamRank !== undefined && (
                <Badge tone="info">Team #{player.teamRank}</Badge>
              )}
            </div>

            <h1 className="font-display text-4xl font-extrabold uppercase leading-none tracking-wide sm:text-5xl">
              {player.nickname}
            </h1>
            <p className="mt-2 text-sm text-muted">{player.fullName ?? "Full name not published"}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
              {player.teamSlug ? (
                <Link
                  href={`/teams/${player.teamSlug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-ink transition-colors hover:text-accent"
                >
                  {player.teamLogo && (
                    <EntityImage src={player.teamLogo} alt={player.teamName ?? ""} fallback={player.teamName ?? "Team"} size={18} padded />
                  )}
                  {player.teamName}
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5" /> Free agent / team not listed
                </span>
              )}
              {player.country && (
                <span className="inline-flex items-center gap-1.5">
                  <Flag className="h-3.5 w-3.5" /> {player.country}
                </span>
              )}
              {age !== null && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" /> {age} years old
                </span>
              )}
              {player.lastSyncedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5" /> Updated {formatRelative(player.lastSyncedAt)}
                </span>
              )}
            </div>

            {player.bio && <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">{player.bio}</p>}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
            <FavoriteButton
              type="player"
              id={player.id}
              initialFavorited={favorites?.players.has(player.id) ?? false}
              authenticated={Boolean(user)}
            />
            {player.sourceUrl && (
              <a href={player.sourceUrl} target="_blank" rel="noreferrer" className={buttonClasses("secondary", "md")}>
                <ExternalLink className="h-4 w-4" /> {player.sourceName}
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-8">
          <section>
            <SectionTitle icon={<Swords className="h-5 w-5" />} title="Performance" subtitle="Verified statistics only" />

            {hasStats ? (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {metrics.map((metric) => (
                    <Metric key={metric.label} {...metric} />
                  ))}
                </div>

                <div className="mt-4">
                  <PerformanceChart points={chartPoints} />
                </div>

                <h3 className="mb-3 mt-7 text-sm font-bold uppercase tracking-wider text-muted">
                  Recent matches
                </h3>
                <div className="panel overflow-x-auto">
                  <table className="w-full min-w-[40rem] text-sm">
                    <thead>
                      <tr className="border-b border-line bg-surface/60 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                        <th className="px-4 py-2.5">Match</th>
                        <th className="px-3 py-2.5">Map</th>
                        <th className="px-3 py-2.5 text-right">K</th>
                        <th className="px-3 py-2.5 text-right">D</th>
                        <th className="px-3 py-2.5 text-right">A</th>
                        <th className="px-3 py-2.5 text-right">ADR</th>
                        <th className="px-4 py-2.5 text-right">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/50">
                      {player.stats.map((row) => (
                        <tr key={`${row.matchId}-${row.mapName ?? "all"}`} className="transition-colors hover:bg-elevated/40">
                          <td className="px-4 py-2.5">
                            <Link href={`/matches/${row.matchSlug}`} className="font-medium transition-colors hover:text-accent">
                              vs {row.opponentName ?? "TBD"}
                            </Link>
                            <p className="text-[10px] text-muted">{row.tournamentName ?? "—"}</p>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-muted">{row.mapName ?? "All maps"}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.kills)}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.deaths)}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.assists)}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.adr, 1)}</td>
                          <td className="px-4 py-2.5 text-right font-bold tabular-nums text-accent">
                            {formatRating(row.rating2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <EmptyState
                icon={<Swords className="h-5 w-5" />}
                title="No verified performance data"
                description="Per-map stats require a configured statistics provider. No K/D, ADR or rating is estimated when the source does not supply it."
                className="py-12"
                action={
                  <Link href="/about" className={buttonClasses("secondary", "sm")}>
                    How data works
                  </Link>
                }
              />
            )}
          </section>

          <section>
            <SectionTitle icon={<Shield className="h-5 w-5" />} title="Career" subtitle="Team history" />
            {player.career.length > 0 ? (
              <div className="panel divide-y divide-line/50">
                {player.career.map((entry, index) => (
                  <div key={`${entry.teamId}-${entry.joinedAt ?? "unknown"}-${index}`} className="flex items-center gap-3 px-4 py-3">
                    <EntityImage src={entry.teamLogo} alt={entry.teamName} fallback={entry.teamName} size={30} padded />
                    <div className="min-w-0 flex-1">
                      <Link href={`/teams/${entry.teamSlug}`} className="text-sm font-semibold transition-colors hover:text-accent">
                        {entry.teamName}
                      </Link>
                      <p className="text-[10px] uppercase tracking-wider text-muted">{entry.role ?? "Team"}</p>
                    </div>
                    <div className="text-right text-[10px] text-muted">
                      {entry.joinedAt ? formatDate(entry.joinedAt) : "—"} —{" "}
                      {entry.isActive ? "present" : entry.leftAt ? formatDate(entry.leftAt) : "—"}
                    </div>
                    {entry.isActive && <Badge tone="accent">Active</Badge>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="panel p-4 text-xs text-muted">No career history is recorded in this snapshot.</div>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="panel p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink">Player facts</h3>
            <dl className="mt-3 space-y-2.5 text-xs">
              <Fact label="Nationality" value={player.country ?? "Not listed"} />
              <Fact label="Country code" value={player.countryCode ?? "—"} />
              <Fact label="Role" value={player.role ?? "Not listed"} />
              <Fact label="Birth date" value={player.birthDate ? formatDate(player.birthDate) : "Not listed"} />
              <Fact label="Current team" value={player.teamName ?? "Free agent"} />
              <Fact label="Source" value={player.sourceName} />
              <Fact label="Last update" value={player.lastSyncedAt ? formatRelative(player.lastSyncedAt) : "Not recorded"} />
            </dl>
          </section>

          <ProviderPanel
            icon={<Crosshair className="h-4 w-4" />}
            title="Equipment"
            fields={["Mouse", "Keyboard", "Headset", "Mousepad", "Monitor", "Polling rate"]}
          />
          <ProviderPanel
            icon={<SlidersHorizontal className="h-4 w-4" />}
            title="CS2 settings"
            fields={["Sensitivity", "DPI", "eDPI", "Zoom sensitivity", "Resolution", "Crosshair"]}
          />
          <ProviderPanel
            icon={<Monitor className="h-4 w-4" />}
            title="Viewmodel"
            fields={["FOV", "Offset X / Y / Z", "Handedness", "Weapon swap", "Helmet", "Flip viewmodel"]}
          />

          <section className="panel p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-ink">
              <PackageOpen className="h-4 w-4 text-accent" /> Skins inventory
            </h3>
            <div className="overflow-hidden rounded-lg border border-line/70">
              <div className="grid grid-cols-[1fr_1fr_auto] gap-2 border-b border-line bg-surface/60 px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-muted">
                <span>Weapon</span>
                <span>Skin</span>
                <span>Source</span>
              </div>
              <p className="px-3 py-4 text-[11px] text-muted">
                No documented inventory is published for this profile. Inventory data is never guessed.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-accent/25 bg-accent-soft p-5 text-[11px] leading-relaxed text-muted">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-accent" /> Data honesty
            </h3>
            <p>
              Identity and career details come from {ATTRIBUTION.liquipedia.name}. Ratings, percentages and ADR are
              rendered only when a stats provider supplies them. Equipment, settings, viewmodel and skins remain
              explicitly unavailable until a verified source is connected.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function SectionTitle({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
        <span className="text-accent">{icon}</span>
        {title}
      </h2>
      {subtitle && <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">{subtitle}</span>}
    </div>
  );
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="stat-tile hover:border-accent/30">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className={`mt-0.5 font-display text-xl font-bold tabular-nums ${highlight ? "text-accent" : "text-ink"}`}>
        {value}
      </p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink/90">{value}</dd>
    </div>
  );
}

function ProviderPanel({
  icon,
  title,
  fields,
}: {
  icon: React.ReactNode;
  title: string;
  fields: string[];
}) {
  return (
    <section className="panel p-5">
      <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-ink">
        <span className="text-accent">{icon}</span>
        {title}
      </h3>
      <div className="mt-3 flex items-start gap-2 rounded-lg border border-dashed border-line bg-bg/30 px-3 py-3">
        <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
        <div>
          <p className="text-[11px] font-semibold text-ink/80">Not published by the connected sources</p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted">
            {fields.join(" · ")}
          </p>
        </div>
      </div>
    </section>
  );
}
