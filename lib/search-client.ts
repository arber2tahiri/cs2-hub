/** Result caps and shared result types used by the header dialog, hero search and search page. */
export const ENTITY_LIMIT = 5;
export const FULL_SEARCH_LIMIT = 40;

export type SearchTeamHit = {
  name: string;
  slug: string;
  logoUrl: string | null;
  worldRank: number | null;
  countryCode?: string | null;
};

export type SearchPlayerHit = {
  nickname: string;
  fullName?: string | null;
  slug: string;
  avatarUrl: string | null;
  teamName: string | null;
  teamSlug?: string | null;
  teamLogo?: string | null;
  countryCode?: string | null;
};

export type SearchTournamentHit = {
  name: string;
  slug: string;
  logoUrl: string | null;
  status: string;
  startDate?: Date | string | null;
};

export type SearchMatchHit = {
  slug: string;
  startsAt: Date | string;
  status: string;
  teamAName: string | null;
  teamBName: string | null;
  teamALogo?: string | null;
  teamBLogo?: string | null;
  tournamentName?: string | null;
};

export type SearchNewsHit = {
  title: string;
  slug: string;
  source: string;
  publishedAt?: Date | string | null;
  imageUrl?: string | null;
};

export type SearchResults = {
  teams: SearchTeamHit[];
  players: SearchPlayerHit[];
  tournaments: SearchTournamentHit[];
  matches: SearchMatchHit[];
  news: SearchNewsHit[];
};

export const EMPTY_SEARCH_RESULTS: SearchResults = {
  teams: [],
  players: [],
  tournaments: [],
  matches: [],
  news: [],
};

export type SearchHitKind = "player" | "team" | "tournament" | "match" | "news";

export type SearchHit = {
  id: string;
  kind: SearchHitKind;
  href: string;
  title: string;
  subtitle?: string;
  meta?: string;
  imageSrc?: string | null;
  imageAlt: string;
  imageType: "avatar" | "logo" | "none";
};

export const SEARCH_GROUP_ORDER: Array<{ kind: SearchHitKind; label: string }> = [
  { kind: "player", label: "Players" },
  { kind: "team", label: "Teams" },
  { kind: "tournament", label: "Tournaments" },
  { kind: "match", label: "Matches" },
  { kind: "news", label: "News" },
];

function shortDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

export function hasSearchResults(results: SearchResults): boolean {
  return (
    results.players.length +
      results.teams.length +
      results.tournaments.length +
      results.matches.length +
      results.news.length >
    0
  );
}

/** Flattens grouped API results into a single navigable list with stable IDs. */
export function buildSearchHits(results: SearchResults, perGroup = ENTITY_LIMIT): SearchHit[] {
  return [
    ...results.players.slice(0, perGroup).map<SearchHit>((player) => ({
      id: `player:${player.slug}`,
      kind: "player",
      href: `/players/${player.slug}`,
      title: player.nickname,
      subtitle: player.fullName || undefined,
      meta: player.teamName ?? "Free agent",
      imageSrc: player.avatarUrl,
      imageAlt: player.nickname,
      imageType: "avatar",
    })),
    ...results.teams.slice(0, perGroup).map<SearchHit>((team) => ({
      id: `team:${team.slug}`,
      kind: "team",
      href: `/teams/${team.slug}`,
      title: team.name,
      subtitle: team.countryCode ?? undefined,
      meta: team.worldRank !== null && team.worldRank !== undefined ? `#${team.worldRank}` : undefined,
      imageSrc: team.logoUrl,
      imageAlt: team.name,
      imageType: "logo",
    })),
    ...results.tournaments.slice(0, perGroup).map<SearchHit>((tournament) => ({
      id: `tournament:${tournament.slug}`,
      kind: "tournament",
      href: `/tournaments/${tournament.slug}`,
      title: tournament.name,
      subtitle: shortDate(tournament.startDate) || undefined,
      meta: tournament.status,
      imageSrc: tournament.logoUrl,
      imageAlt: tournament.name,
      imageType: "logo",
    })),
    ...results.matches.slice(0, perGroup).map<SearchHit>((match) => ({
      id: `match:${match.slug}`,
      kind: "match",
      href: `/matches/${match.slug}`,
      title: `${match.teamAName ?? "TBD"} vs ${match.teamBName ?? "TBD"}`,
      subtitle: match.tournamentName ?? undefined,
      meta: shortDate(match.startsAt) || undefined,
      imageSrc: match.teamALogo,
      imageAlt: match.teamAName ?? "Team A",
      imageType: "logo",
    })),
    ...results.news.slice(0, perGroup).map<SearchHit>((article) => ({
      id: `news:${article.slug}`,
      kind: "news",
      href: `/news/${article.slug}`,
      title: article.title,
      subtitle: article.source,
      meta: shortDate(article.publishedAt) || undefined,
      imageSrc: null,
      imageAlt: "News",
      imageType: "none",
    })),
  ];
}

export function searchHref(query: string): string {
  return `/search?q=${encodeURIComponent(query.trim())}`;
}
