export const SITE = {
  name: "CS2 HUB",
  shortName: "CS2 HUB",
  tagline: "Everything Counter-Strike in One Place.",
  description:
    "A premium, data-driven Counter-Strike 2 esports platform. Live scores, matches, tournaments, teams, players, rankings and news — in one place.",
  url:
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    process.env.APP_URL?.replace(/\/$/, "") ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000"),
  locale: "en_US",
  twitter: "@cs2hub",
  themeColor: "#090B10",
  accentColor: "#FF6B35",
} as const;

export const NAV_ITEMS = [
  { href: "/", label: "Home", exact: true },
  { href: "/matches", label: "Matches" },
  { href: "/calendar", label: "Calendar" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/teams", label: "Teams" },
  { href: "/players", label: "Players" },
  { href: "/rankings", label: "Rankings" },
  { href: "/news", label: "News" },
  { href: "/favorites", label: "My Favorites" },
] as const;

export const MATCH_STATUS = {
  live: { label: "Live", tone: "live" },
  upcoming: { label: "Upcoming", tone: "accent" },
  completed: { label: "Completed", tone: "muted" },
  pending: { label: "Pending", tone: "muted" },
  canceled: { label: "Canceled", tone: "danger" },
  postponed: { label: "Postponed", tone: "warning" },
} as const;

export const NEWS_CATEGORIES = [
  { value: "latest", label: "Latest News", categories: [] },
  { value: "cs2-updates", label: "CS2 Updates", categories: ["cs2-updates", "update", "patch", "valve"] },
  { value: "esports", label: "Esports", categories: ["esports", "latest"] },
  { value: "transfers", label: "Transfers", categories: ["transfers"] },
  { value: "tournaments", label: "Tournaments", categories: ["tournament", "tournaments", "major"] },
  { value: "team", label: "Team News", categories: ["team"] },
  { value: "player", label: "Player News", categories: ["player"] },
  { value: "skins", label: "Skins and Updates", categories: ["skins", "skin"] },
] as const;

const NEWS_CATEGORY_LABELS: Record<string, string> = {
  latest: "News",
  esports: "Esports",
  "cs2-updates": "CS2 Updates",
  update: "CS2 Updates",
  patch: "CS2 Updates",
  valve: "CS2 Updates",
  transfers: "Transfers",
  tournament: "Tournaments",
  tournaments: "Tournaments",
  major: "Tournaments",
  team: "Team News",
  player: "Player News",
  skins: "Skins and Updates",
  skin: "Skins and Updates",
};

export function newsCategoryLabel(category: string): string {
  return NEWS_CATEGORY_LABELS[category] ?? "News";
}

export const CS2_MAPS = ["Ancient", "Anubis", "Dust2", "Inferno", "Mirage", "Nuke", "Train", "Overpass", "Cache"] as const;

export const ATTRIBUTION = {
  liquipedia: {
    name: "Liquipedia",
    url: "https://liquipedia.net/counterstrike",
    license: "CC-BY-SA 3.0",
  },
  valve: {
    name: "Valve Regional Standings",
    url: "https://liquipedia.net/counterstrike/Valve_Regional_Standings",
  },
  pandascore: { name: "PandaScore", url: "https://pandascore.co" },
} as const;

export const PAGE_SIZE = 24;
