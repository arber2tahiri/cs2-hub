import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Flag,
  Shield,
  Swords,
  UserRound,
} from "lucide-react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityImage, PlayerAvatar } from "@/components/ui/entity-image";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds, getPlayerBySlug } from "@/lib/queries";
import { formatDate, formatNumber, kdRatio, formatRating, formatPercent } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const player = await getPlayerBySlug(slug).catch(() => null);
  if (!player) notFound();
  return {
    title: player.nickname,
    description: `${player.nickname}${player.teamName ? ` (${player.teamName})` : ""}${
      player.country ? ` â€” ${player.country}` : ""
    }. Career history and stats on CS2 HUB.`,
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

  return (
    <div className="container-page py-8">
      <Link
        href="/players"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> All players
      </Link>

      <section className="card relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-accent-sheen opacity-50" aria-hidden />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <PlayerAvatar src={player.avatarUrl} name={player.nickname} size={112} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {player.role && <Badge tone="accent">{player.role}</Badge>}
              {player.countryCode && <Badge tone="muted">{player.countryCode}</Badge>}
              {player.teamRank !== null && <Badge tone="info">Team #{player.teamRank}</Badge>}
            </div>
            <h1 className="font-display text-4xl font-extrabold uppercase tracking-wide sm:text-5xl">
              {player.nickname}
            </h1>
            <p className="mt-1 text-sm text-muted">{player.fullName ?? "Full name not published"}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted">
              {player.teamSlug ? (
                <Link
                  href={`/teams/${player.teamSlug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-accent"
                >
                  {player.teamLogo && <EntityImage src={player.teamLogo} alt={player.teamName ?? ""} size={18} />}
                  {player.teamName}
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5" /> Free agent / team not listed
                </span>
              )}
              {player.country && (
                <span className="inline-flex items-center gap-1">
                  <Flag className="h-3.5 w-3.5" /> {player.country}
                </span>
              )}
              {age !== null && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" /> {age} years old
                </span>
              )}
            </div>
            {player.bio && <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{player.bio}</p>}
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
                <ExternalLink className="h-4 w-4" /> Liquipedia
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
            <Swords className="h-5 w-5 text-accent" /> Performance
          </h2>
          {hasStats ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Metric label="Maps" value={formatNumber(player.aggregate.maps)} />
                <Metric label="K/D" value={kdRatio(player.aggregate.kills, player.aggregate.deaths)} />
                <Metric label="Rating" value={formatRating(player.aggregate.avgRating)} highlight />
                <Metric label="ADR" value={formatNumber(player.aggregate.avgAdr, 1)} />
                <Metric label="Kills" value={formatNumber(player.aggregate.kills)} />
                <Metric label="Deaths" value={formatNumber(player.aggregate.deaths)} />
                <Metric label="Assists" value={formatNumber(player.aggregate.assists)} />
                <Metric label="HS%" value={formatPercent(player.aggregate.avgHs)} />
              </div>

              <h3 className="mb-3 mt-7 text-sm font-semibold uppercase tracking-wider text-muted">Recent matches</h3>
              <div className="card overflow-x-auto">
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
                      <tr key={`${row.matchId}-${row.mapName ?? "all"}`} className="hover:bg-elevated/40">
                        <td className="px-4 py-2.5">
                          <Link href={`/matches/${row.matchSlug}`} className="font-medium hover:text-accent">
                            vs {row.opponentName ?? "TBD"}
                          </Link>
                          <p className="text-[10px] text-muted">{row.tournamentName ?? "â€”"}</p>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-muted">{row.mapName ?? "All maps"}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.kills)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.deaths)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.assists)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(row.adr, 1)}</td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-accent">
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
              title="No performance statistics available"
              description="Per-map player statistics are supplied by PandaScore and are not part of the Liquipedia snapshot. Add PANDASCORE_API_TOKEN to ingest real K/D, ADR and rating data."
              className="py-12"
              action={
                <Link href="/about" className={buttonClasses("secondary", "sm")}>
                  How data works
                </Link>
              }
            />
          )}

          <h2 className="mb-3 mt-8 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
            <Shield className="h-5 w-5 text-accent" /> Career
          </h2>
          {player.career.length > 0 ? (
            <div className="card divide-y divide-line/50">
              {player.career.map((entry) => (
                <div key={`${entry.teamId}-${entry.joinedAt ?? "unknown"}`} className="flex items-center gap-3 px-4 py-3">
                  <EntityImage src={entry.teamLogo} alt={entry.teamName} size={28} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/teams/${entry.teamSlug}`} className="text-sm font-semibold hover:text-accent">
                      {entry.teamName}
                    </Link>
                    <p className="text-[10px] uppercase tracking-wider text-muted">{entry.role}</p>
                  </div>
                  <div className="text-right text-[10px] text-muted">
                    {entry.joinedAt ? formatDate(entry.joinedAt) : "â€”"} â€”{" "}
                    {entry.isActive ? "present" : entry.leftAt ? formatDate(entry.leftAt) : "â€”"}
                  </div>
                  {entry.isActive && <Badge tone="accent">Active</Badge>}
                </div>
              ))}
            </div>
          ) : (
            <div className="card p-4 text-xs text-muted">No career history is recorded in this snapshot.</div>
          )}
        </section>

        <aside className="space-y-6">
          <section className="card p-5">
            <h3 className="text-sm font-semibold">Player facts</h3>
            <dl className="mt-3 space-y-2 text-xs">
              <Fact label="Nationality" value={player.country ?? "Not listed"} />
              <Fact label="Country code" value={player.countryCode ?? "â€”"} />
              <Fact label="Role" value={player.role ?? "Not listed"} />
              <Fact label="Birth date" value={player.birthDate ? formatDate(player.birthDate) : "Not listed"} />
              <Fact label="Current team" value={player.teamName ?? "Free agent"} />
              <Fact label="Source" value={player.sourceName} />
            </dl>
          </section>

          <section className="card p-5 text-[11px] leading-relaxed text-muted">
            <h3 className="mb-2 text-sm font-semibold text-ink">Data honesty</h3>
            <p>
              Profile details come from Liquipedia. Percentages, ADR and ratings are only rendered when the
              provider supplies them. Unknown values stay blank rather than being estimated.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="card p-3">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className={`mt-0.5 font-display text-xl font-bold tabular-nums ${highlight ? "text-accent" : ""}`}>{value}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink/85">{value}</dd>
    </div>
  );
}


