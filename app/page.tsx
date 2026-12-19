import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  CircleDot,
  Crosshair,
  Database,
  Radio,
  Search,
  Swords,
  Trophy,
  Users,
  UserRound,
} from "lucide-react";
import { MatchCard, MatchRow } from "@/components/matches/match-card";
import { NewsCard } from "@/components/news/news-card";
import { RankingTable } from "@/components/rankings/ranking-table";
import { TournamentCard } from "@/components/tournaments/tournament-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityImage } from "@/components/ui/entity-image";
import { SectionHeader } from "@/components/ui/section-header";
import { HeroSearch } from "@/components/search/hero-search";
import { getHomeData } from "@/lib/queries";
import { ATTRIBUTION, SITE } from "@/lib/constants";
import { formatMatchDay, formatRelative } from "@/lib/format";

export default async function HomePage() {
  const data = await getHomeData().catch(() => null);

  if (!data) {
    return (
      <div className="container-page py-20">
        <EmptyState
          icon={<Database className="h-5 w-5" />}
          title="Data is warming up"
          description="The database is not reachable right now. Start the app with the embedded database or configure DATABASE_URL, then seed it with npm run db:seed."
          action={
            <Link href="/about" className={buttonClasses("primary", "md")}>
              Setup & data guide
            </Link>
          }
        />
      </div>
    );
  }

  const { live, upcoming, recent, featured, latestNews, rankingsPreview, stats } = data;
  const nextMatch = live[0] ?? upcoming[0] ?? null;
  const [leadNews, ...otherNews] = latestNews;
  const totalUpcoming = upcoming.length;

  return (
    <div className="pb-16">
      {/* â”€â”€ Hero â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="relative overflow-hidden border-b border-line/70 bg-[#0b0e14]">
        <div className="pointer-events-none absolute inset-0 bg-accent-sheen opacity-70" aria-hidden />
        <div className="container-page relative grid gap-10 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-20">
          <div className="animate-fade-up">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-muted px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
              <Radio className="h-3 w-3" />
              Counter-Strike intelligence
            </div>
            <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              Everything
              <br />
              Counter-Strike
              <br />
              <span className="text-accent">in one place.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Live scores, fixtures, results, tournaments, world rankings, teams, players and news.
              Real data from Liquipedia and the Valve Regional Standings — never invented.
            </p>

            <div className="mt-7 max-w-xl">
              <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                <Search className="h-3 w-3 text-accent" />
                Quick search
              </p>
              <HeroSearch />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted/80">Trending:</span>
                {["MOUZ", "donk", "ZywOo", "Major"].map((term) => (
                  <Link
                    key={term}
                    href={`/search?q=${encodeURIComponent(term)}`}
                    className="rounded-full border border-line/80 bg-surface/40 px-3 py-1 text-[11px] font-medium text-muted transition-colors hover:border-accent/40 hover:bg-accent-muted hover:text-accent"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/matches" className={buttonClasses("primary", "lg")}>
                <Swords className="h-4 w-4" /> Browse matches
              </Link>
              <Link href="/rankings" className={buttonClasses("secondary", "lg")}>
                <Trophy className="h-4 w-4" /> World rankings
              </Link>
            </div>

            <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Teams", value: stats.teams, icon: Users },
                { label: "Players", value: stats.players, icon: UserRound },
                { label: "Tournaments", value: stats.tournaments, icon: Trophy },
                { label: "Matches", value: stats.matches, icon: Swords },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line/70 bg-surface/40 px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-muted">
                    <item.icon className="h-3 w-3" /> {item.label}
                  </dt>
                  <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Match center spotlight */}
          <div className="relative">
            {nextMatch ? (
              <div className="card relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-line/60 bg-surface/60 px-5 py-3">
                  <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                    {nextMatch.status === "live" ? (
                      <>
                        <span className="h-1.5 w-1.5 animate-pulse-live rounded-full bg-live" /> Live now
                      </>
                    ) : (
                      <>
                        <CircleDot className="h-3 w-3 text-accent" /> Up next
                      </>
                    )}
                  </span>
                  <Badge tone={nextMatch.status === "live" ? "live" : "accent"}>
                    {nextMatch.format.toUpperCase()}
                  </Badge>
                </div>

                <div className="p-5">
                  <p className="mb-1 truncate text-[11px] font-semibold uppercase tracking-wider text-accent">
                    {nextMatch.tournamentName ?? "Tournament TBD"}
                  </p>
                  <p className="mb-5 text-[11px] text-muted">
                    {nextMatch.stage ?? "Stage TBD"} Â· {formatMatchDay(nextMatch.startsAt)}
                  </p>

                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <SpotlightTeam
                      name={nextMatch.teamAName}
                      logo={nextMatch.teamALogo}
                      rank={nextMatch.teamARank}
                    />
                    <div className="text-center">
                      <p className="font-display text-2xl font-bold tabular-nums text-ink/70">
                        {nextMatch.scoreA !== null && nextMatch.scoreB !== null
                          ? `${nextMatch.scoreA} â€“ ${nextMatch.scoreB}`
                          : "VS"}
                      </p>
                    </div>
                    <SpotlightTeam
                      name={nextMatch.teamBName}
                      logo={nextMatch.teamBLogo}
                      rank={nextMatch.teamBRank}
                      align="right"
                    />
                  </div>

                  <Link
                    href={`/matches/${nextMatch.slug}`}
                    className={buttonClasses("secondary", "md", "mt-6 w-full")}
                  >
                    Match center <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No fixtures scheduled"
                description="No upcoming matches are stored yet. Refresh the data pipeline or enable PandaScore for live fixtures."
                action={
                  <Link href="/calendar" className={buttonClasses("secondary", "sm")}>
                    Open calendar
                  </Link>
                }
              />
            )}

            <div className="mt-3 flex items-center justify-between rounded-lg border border-line/60 bg-surface/30 px-4 py-2.5 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3 w-3" /> {stats.teams} teams Â· {stats.matches} matches indexed
              </span>
              <span>{stats.live > 0 ? `${stats.live} live` : "Live feed optional"}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page space-y-14 py-12">
        {/* Live + upcoming */}
        {(live.length > 0 || upcoming.length > 0) && (
          <section>
            <SectionHeader
              title={live.length > 0 ? "Live & upcoming" : "Upcoming matches"}
              subtitle={
                live.length > 0
                  ? `${live.length} live Â· ${totalUpcoming} scheduled`
                  : `Next ${Math.min(6, totalUpcoming)} fixtures from the match ticker`
              }
              href="/matches"
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...live, ...upcoming].slice(0, 6).map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          </section>
        )}

        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          {/* Rankings */}
          <section>
            <SectionHeader
              title="World rankings"
              subtitle="Latest Valve Regional Standings snapshot"
              href="/rankings"
              linkLabel="Full table"
            />
            {rankingsPreview.length > 0 ? (
              <RankingTable rows={rankingsPreview} compact />
            ) : (
              <EmptyState title="No ranking snapshot" description="The rankings feed has not been loaded yet." />
            )}
          </section>

          {/* Featured tournaments */}
          <section>
            <SectionHeader title="Featured events" href="/tournaments" linkLabel="All events" />
            {featured.length > 0 ? (
              <div className="space-y-3">
                {featured.slice(0, 3).map((tournament) => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Trophy className="h-5 w-5" />}
                title="No active events"
                description="No ongoing or upcoming tournaments are stored right now."
              />
            )}
          </section>
        </div>

        {/* News */}
        <section>
          <SectionHeader
            title="Latest news"
            subtitle="Headlines from real esports publishers"
            href="/news"
            linkLabel="All news"
          />
          {latestNews.length > 0 ? (
            <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
              {leadNews && <NewsCard article={leadNews} variant="featured" />}
              <div className="card p-4">
                <div className="space-y-0.5">
                  {otherNews.map((article) => (
                    <NewsCard key={article.id} article={article} variant="compact" />
                  ))}
                </div>
                {otherNews.length === 0 && (
                  <p className="py-6 text-center text-xs text-muted">No additional headlines yet.</p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No headlines yet"
              description="Run npm run data:news to pull real headlines from public RSS feeds."
            />
          )}
        </section>

        {/* Recent results */}
        <section>
          <SectionHeader
            title="Recent results"
            subtitle="Completed matches from the match ticker"
            href="/matches?status=completed"
            linkLabel="All results"
          />
          {recent.length > 0 ? (
            <div className="card overflow-hidden">
              {recent.map((match) => (
                <MatchRow key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <EmptyState title="No results yet" description="Completed matches will appear here after the next sync." />
          )}
        </section>

        {/* Data note */}
        <section className="rounded-xl border border-line/60 bg-surface/30 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Activity className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="text-sm font-semibold">Transparent by design</p>
                <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">
                  Rankings, teams, players, tournaments and fixtures are ingested from{" "}
                  <a
                    href={ATTRIBUTION.liquipedia.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink/80 underline decoration-line underline-offset-2 hover:text-accent"
                  >
                    Liquipedia
                  </a>{" "}
                  ({ATTRIBUTION.liquipedia.license}) and the{" "}
                  <a
                    href={ATTRIBUTION.valve.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink/80 underline decoration-line underline-offset-2 hover:text-accent"
                  >
                    Valve Regional Standings
                  </a>
                  . Live scores and per-map statistics require a PandaScore token and are clearly
                  labelled when unavailable. Last snapshot:{" "}
                  {stats.lastSync ? formatRelative(stats.lastSync) : "not recorded"}.
                </p>
              </div>
            </div>
            <Link href="/about" className={buttonClasses("secondary", "sm", "shrink-0")}>
              <Crosshair className="h-3.5 w-3.5" /> About {SITE.shortName}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function SpotlightTeam({
  name,
  logo,
  rank,
  align = "left",
}: {
  name: string | null;
  logo: string | null;
  rank: number | null;
  align?: "left" | "right";
}) {
  return (
    <div className={`flex flex-col items-center gap-2 ${align === "right" ? "text-right" : "text-left"}`}>
      <EntityImage src={logo} alt={name ?? "TBD"} fallback={name ?? "TBD"} size={56} padded />
      <div>
        {rank !== null && <p className="text-[9px] font-bold uppercase tracking-wider text-accent">#{rank}</p>}
        <p className={`text-xs font-semibold leading-tight ${name ? "text-ink" : "italic text-muted"}`}>
          {name ?? "TBD"}
        </p>
      </div>
    </div>
  );
}

