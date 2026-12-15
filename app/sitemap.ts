import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";
import {
  getLatestNews,
  getRankingPreview,
  getRecentMatches,
  getTeams,
  getTournaments,
} from "@/lib/queries";

export const revalidate = 3600;

const BASE = SITE.url.replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${BASE}/matches`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${BASE}/calendar`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/tournaments`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/teams`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/players`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE}/rankings`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/news`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${BASE}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE}/login`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/register`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const [teams, tournaments, matches, news, rankings] = await Promise.all([
    getTeams({ pageSize: 60 }).catch(() => ({ items: [] as Array<{ slug: string }> })),
    getTournaments({ pageSize: 48 }).catch(() => ({ items: [] as Array<{ slug: string }> })),
    getRecentMatches(200).catch(() => [] as Array<{ slug: string; startsAt: Date | string }>),
    getLatestNews(40).catch(() => [] as Array<{ slug: string; publishedAt: Date | string }>),
    getRankingPreview(100).catch(() => [] as Array<{ teamSlug: string }>),
  ]);

  const seenTeam = new Set<string>();
  for (const team of teams.items) {
    if (seenTeam.has(team.slug)) continue;
    seenTeam.add(team.slug);
    entries.push({ url: `${BASE}/teams/${team.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.6 });
  }
  for (const row of rankings) {
    if (seenTeam.has(row.teamSlug)) continue;
    seenTeam.add(row.teamSlug);
    entries.push({ url: `${BASE}/teams/${row.teamSlug}`, lastModified: now, changeFrequency: "weekly", priority: 0.6 });
  }
  for (const tournament of tournaments.items) {
    entries.push({
      url: `${BASE}/tournaments/${tournament.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }
  for (const match of matches) {
    entries.push({
      url: `${BASE}/matches/${match.slug}`,
      lastModified: new Date(match.startsAt),
      changeFrequency: "daily",
      priority: 0.5,
    });
  }
  for (const article of news) {
    entries.push({
      url: `${BASE}/news/${article.slug}`,
      lastModified: new Date(article.publishedAt),
      changeFrequency: "weekly",
      priority: 0.5,
    });
  }

  return entries;
}

