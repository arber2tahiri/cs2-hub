import type {
  EsportsProvider,
  ProviderMatch,
  ProviderMap,
  ProviderPlayerStat,
  ProviderTeam,
  ProviderTournament,
} from "./types";

/**
 * PandaScore adapter.
 *
 * Endpoint note: CS2 data lives under the legacy /csgo/ prefix. We explicitly
 * filter by videogame title `cs-2`.
 *
 * Plans:
 *  - Free / Fixtures: upcoming, running and past matches + teams + tournaments.
 *  - Historical: match detail + per-map player statistics.
 *  - Live/Basic Live: live match data. The REST API is polled in a controlled
 *    way; PandaScore's WebSocket feed can be added behind this adapter later.
 *
 * Docs: https://developers.pandascore.co/docs/counter-strike
 */

const BASE = process.env.PANDASCORE_BASE_URL ?? "https://api.pandascore.co";
const CS2_TITLE = "cs-2";
const MAX_PER_PAGE = 50;

type PsTeam = {
  id: number;
  name: string;
  slug: string;
  acronym?: string | null;
  image_url?: string | null;
  location?: string | null;
};

type PsOpponent = { opponent: PsTeam | null; type: string };

type PsMatch = {
  id: number;
  slug: string;
  name: string;
  status: string;
  scheduled_at: string | null;
  begin_at: string | null;
  end_at: string | null;
  number_of_games: number;
  opponents: PsOpponent[];
  results: Array<{ score: number; team_id: number }>;
  winner_id: number | null;
  tournament?: {
    id: number;
    name: string;
    slug: string;
    tier?: string | null;
    prizepool?: string | number | null;
    begin_at?: string | null;
    end_at?: string | null;
    image_url?: string | null;
  } | null;
  league?: { name: string; image_url?: string | null };
  serie?: { full_name?: string; name?: string } | null;
  streams_list?: Array<{ raw_url: string; main?: boolean; official?: boolean }>;
};

type PsGame = {
  id: number;
  position: number;
  status: string;
  map?: { name: string; slug: string } | null;
  winner?: { id: number } | null;
  players?: Array<{
    player: {
      id: number;
      name: string;
      first_name?: string | null;
      last_name?: string | null;
      nationality?: string | null;
      image_url?: string | null;
    };
    team?: PsTeam | null;
    kills?: number | null;
    deaths?: number | null;
    assists?: number | null;
    headshots?: number | null;
    adr?: number | null;
    rating?: number | null;
    kast?: number | null;
    first_kills_diff?: number | null;
  }> | null;
  results?: Array<{ score: number; team_id: number }>;
  rounds_score?: Array<{ score: number; team_id: number }>;
  teams?: PsTeam[];
};

let lastCall = 0;
let callCount = 0;
let windowStart = Date.now();

async function request<T>(path: string, params: Record<string, string> = {}, revalidate = 10): Promise<T> {
  const token = process.env.PANDASCORE_API_TOKEN;
  if (!token) throw new Error("PANDASCORE_API_TOKEN is not configured");

  // Local guard: PandaScore free plan allows 1000 requests/hour.
  const now = Date.now();
  if (now - windowStart > 60 * 60 * 1000) {
    windowStart = now;
    callCount = 0;
  }
  if (callCount > 900) throw new Error("PandaScore hourly rate limit guard reached");
  callCount++;

  // Small serialization gap protects against parallel page bursts.
  const wait = 250 - (Date.now() - lastCall);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastCall = Date.now();

  const search = new URLSearchParams({ token, ...params });
  const response = await fetch(`${BASE}${path}?${search.toString()}`, {
    headers: { Accept: "application/json" },
    next: { revalidate },
    signal: AbortSignal.timeout(20_000),
  });

  if (response.status === 429) {
    throw new Error("PandaScore rate limit reached. Try again shortly.");
  }
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`PandaScore ${response.status}: ${body.slice(0, 220)}`);
  }
  return (await response.json()) as T;
}

function normalizeTeam(team: PsTeam | null): ProviderTeam | null {
  if (!team) return null;
  return {
    providerId: String(team.id),
    name: team.name,
    slug: team.slug,
    acronym: team.acronym ?? null,
    logoUrl: team.image_url ?? null,
    countryCode: team.location ?? null,
  };
}

function mapStatus(status: string): ProviderMatch["status"] {
  switch (status) {
    case "running":
      return "live";
    case "finished":
      return "completed";
    case "canceled":
      return "canceled";
    case "postponed":
      return "postponed";
    case "not_started":
    case "upcoming":
      return "upcoming";
    default:
      return "pending";
  }
}

function normalizeMatch(match: PsMatch): ProviderMatch {
  const [a, b] = match.opponents ?? [];
  const teamA = normalizeTeam(a?.opponent ?? null);
  const teamB = normalizeTeam(b?.opponent ?? null);
  const scoreFor = (providerId?: string | null) => {
    if (!providerId) return null;
    const result = match.results?.find((r) => String(r.team_id) === providerId);
    return result ? result.score : null;
  };
  const stream = match.streams_list?.find((s) => s.main && s.official) ?? match.streams_list?.[0];
  const tournament: ProviderTournament | null = match.tournament
    ? {
        providerId: String(match.tournament.id),
        name: match.tournament.name,
        slug: match.tournament.slug,
        tier: match.tournament.tier ?? null,
        prizePoolUsd:
          typeof match.tournament.prizepool === "string"
            ? Number(match.tournament.prizepool) || null
            : (match.tournament.prizepool ?? null),
        startDate: match.tournament.begin_at ?? null,
        endDate: match.tournament.end_at ?? null,
        logoUrl: match.league?.image_url ?? null,
      }
    : null;

  return {
    providerId: String(match.id),
    slug: match.slug,
    name: match.name,
    status: mapStatus(match.status),
    startsAt: match.scheduled_at ?? match.begin_at ?? new Date().toISOString(),
    endedAt: match.end_at,
    format: `bo${match.number_of_games ?? 3}`,
    teamA,
    teamB,
    scoreA: scoreFor(teamA?.providerId),
    scoreB: scoreFor(teamB?.providerId),
    winnerProviderId: match.winner_id ? String(match.winner_id) : null,
    tournament,
    stage: match.serie?.full_name ?? match.serie?.name ?? null,
    streamUrl: stream?.raw_url ?? null,
    updatedAt: new Date().toISOString(),
  };
}

function normalizeGame(game: PsGame): ProviderMap {
  const scoreA = game.rounds_score?.[0]?.score ?? game.results?.[0]?.score ?? null;
  const scoreB = game.rounds_score?.[1]?.score ?? game.results?.[1]?.score ?? null;
  const players: ProviderPlayerStat[] = (game.players ?? []).map((entry) => ({
    providerPlayerId: String(entry.player.id),
    nickname: entry.player.name,
    fullName: [entry.player.first_name, entry.player.last_name].filter(Boolean).join(" ") || null,
    countryCode: entry.player.nationality ?? null,
    teamProviderId: entry.team ? String(entry.team.id) : null,
    kills: entry.kills ?? null,
    deaths: entry.deaths ?? null,
    assists: entry.assists ?? null,
    headshots: entry.headshots ?? null,
    adr: entry.adr ?? null,
    rating: entry.rating ?? null,
    kast: entry.kast ?? null,
    rounds: null,
    firstKills: entry.first_kills_diff ?? null,
    firstDeaths: null,
  }));
  return {
    providerId: String(game.id),
    position: game.position,
    name: game.map?.name ?? "Unknown map",
    status: game.status === "finished" ? "completed" : game.status === "running" ? "live" : "pending",
    scoreA,
    scoreB,
    winnerProviderId: game.winner?.id ? String(game.winner.id) : null,
    players,
  };
}

class PandaScoreProvider implements EsportsProvider {
  readonly id = "pandascore";
  readonly name = "PandaScore";
  readonly capabilities = {
    liveScores: true,
    detailedStats: true,
    playerStats: true,
    rankings: false,
    news: false,
    realtime: "polling" as const,
  };

  isConfigured(): boolean {
    return Boolean(process.env.PANDASCORE_API_TOKEN);
  }

  private async list(
    path: string,
    limit: number,
    sort?: string,
  ): Promise<ProviderMatch[]> {
    const matches = await request<PsMatch[]>(
      path,
      {
        "page[size]": String(Math.min(limit, MAX_PER_PAGE)),
        "filter[videogame_title]": CS2_TITLE,
        ...(sort ? { sort } : {}),
      },
      path.includes("running") ? 5 : 60,
    );
    return (matches ?? []).map(normalizeMatch);
  }

  async fetchLiveMatches(): Promise<ProviderMatch[]> {
    return this.list("/csgo/matches/running", MAX_PER_PAGE);
  }

  async fetchUpcomingMatches(limit = MAX_PER_PAGE): Promise<ProviderMatch[]> {
    return this.list("/csgo/matches/upcoming", limit, "scheduled_at");
  }

  async fetchRecentMatches(limit = MAX_PER_PAGE): Promise<ProviderMatch[]> {
    return this.list("/csgo/matches/past", limit, "-scheduled_at");
  }

  async fetchMatch(providerId: string): Promise<ProviderMatch | null> {
    try {
      const match = await request<PsMatch>(`/csgo/matches/${providerId}`, {}, 5);
      const normalized = normalizeMatch(match);
      // Detailed maps/stats require a Historical plan. A 403 here is expected
      // on the free plan and must degrade gracefully.
      try {
        const games = await request<PsGame[]>(`/csgo/matches/${providerId}/games`, {}, 5);
        normalized.maps = (games ?? []).map(normalizeGame);
      } catch {
        normalized.maps = [];
      }
      return normalized;
    } catch (error) {
      console.warn("[pandascore] match fetch failed", providerId, (error as Error).message);
      return null;
    }
  }
}

export const pandascore = new PandaScoreProvider();

