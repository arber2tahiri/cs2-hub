/**
 * Real news ingestion.
 *
 * Uses public RSS feeds (no API key required) and, if NEWS_API_KEY is present,
 * NewsAPI.org as an additional source. Each headline keeps its original URL,
 * author and source. Article bodies are NOT copied — the app links out to the
 * publisher, which keeps the integration within fair-use linking norms.
 *
 * Output: data/news.json (committed snapshot, deduplicated by URL)
 * Usage:  npm run data:news
 */
import fs from "node:fs/promises";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import Parser from "rss-parser";

loadEnv({ path: ".env.local" });
loadEnv();

const OUT = path.join(process.cwd(), "data", "news.json");
const UA =
  process.env.LIQUIPEDIA_USER_AGENT ??
  "CS2HUB/1.0 (educational project; contact@example.com)";

const DEFAULT_FEEDS = [
  "https://esportsinsider.com/feed",
  "https://news.google.com/rss/search?q=%22Counter-Strike%22+esports&hl=en-US&gl=US&ceid=US:en",
  "https://news.google.com/rss/search?q=%22Counter-Strike+2%22+update+Valve&hl=en-US&gl=US&ceid=US:en",
];

type NewsItem = {
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  url: string;
  imageUrl: string | null;
  source: string;
  author: string | null;
  category: string;
  publishedAt: string;
};

const parser = new Parser({
  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: false }],
      ["media:thumbnail", "mediaThumbnail", { keepArray: false }],
      ["source", "sourceName"],
    ],
  },
});

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function hash(value: string): string {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (Math.imul(31, h) + value.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36).slice(0, 6);
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function excerptOf(value: string | undefined | null, length = 260): string | null {
  if (!value) return null;
  const text = stripHtml(value);
  if (!text) return null;
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}

function inferCategory(title: string, description: string): string {
  const text = `${title} ${description}`;
  if (/\b(skin|skins|case|cases|knife|knives|glove|gloves|sticker|stickers|trade[- ]?up|inventory|float|pattern|operation pass)\b/i.test(text))
    return "skins";
  if (/patch|update|valve|anti[- ]?cheat|server|netcode|premier|overhaul|release|beta/i.test(text))
    return "cs2-updates";
  if (/\bmajor\b|major championship/i.test(text)) return "tournaments";
  if (/transfer|roster|signs?|joins?|leaves?|benched|bench|coach|free agent|departure/i.test(text))
    return "transfers";
  if (/tournament|event|qualifier|bracket|prize pool|lan\b|playoffs|group stage/i.test(text))
    return "tournaments";
  if (/player|awper|rifler|igl|entry fragger|mvp/i.test(text)) return "player";
  if (/\bteam\b|\borg(?:anisation|anization)?\b|esports club/i.test(text)) return "team";
  return "esports";
}

function isRelevant(title: string, description: string): boolean {
  const text = `${title} ${description}`;
  return /counter[- ]?strike|\bcs2\b|\bcsgo\b|\bcs:go\b|\bvalve\b|\bhltv\b|liquipedia|\bmajor\b/i.test(
    text,
  );
}

function pickImage(item: Parser.Item & Record<string, unknown>): string | null {
  const enclosure = item.enclosure as { url?: string } | undefined;
  if (enclosure?.url) return enclosure.url;
  const media = item.mediaContent as { $?: { url?: string } } | undefined;
  if (media?.$?.url) return media.$.url;
  const thumb = item.mediaThumbnail as { $?: { url?: string } } | undefined;
  if (thumb?.$?.url) return thumb.$.url;
  const html = (item["content:encoded"] as string | undefined) ?? (item.content as string | undefined);
  if (html) {
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match) return match[1];
  }
  return null;
}

async function fetchFeed(url: string): Promise<Array<Parser.Item & Record<string, unknown>>> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml, */*" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const feed = await parser.parseString(xml);
  return (feed.items ?? []) as unknown as Array<Parser.Item & Record<string, unknown>>;
}

async function fetchNewsApi(): Promise<NewsItem[]> {
  const key = process.env.NEWS_API_KEY;
  if (!key) return [];
  const url = new URL("https://newsapi.org/v2/everything");
  url.searchParams.set("q", '"Counter-Strike" OR CS2 OR CSGO');
  url.searchParams.set("language", "en");
  url.searchParams.set("sortBy", "publishedAt");
  url.searchParams.set("pageSize", "50");
  const res = await fetch(url, {
    headers: { "X-Api-Key": key },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) {
    console.warn(`  NewsAPI: HTTP ${res.status}`);
    return [];
  }
  const data = (await res.json()) as {
    articles?: Array<{
      title: string;
      description: string | null;
      url: string;
      urlToImage: string | null;
      publishedAt: string;
      author: string | null;
      source: { name: string };
    }>;
  };
  return (data.articles ?? [])
    .filter((a) => a.title && a.url && isRelevant(a.title, a.description ?? ""))
    .map((a) => ({
      slug: `${slugify(a.title)}-${hash(a.url)}`,
      title: stripHtml(a.title),
      excerpt: excerptOf(a.description),
      content: null,
      url: a.url,
      imageUrl: a.urlToImage,
      source: a.source?.name ?? "NewsAPI",
      author: a.author ? stripHtml(a.author) : null,
      category: inferCategory(a.title, a.description ?? ""),
      publishedAt: new Date(a.publishedAt).toISOString(),
    }));
}

async function main() {
  const feeds = (process.env.NEWS_RSS_FEEDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const urls = feeds.length ? feeds : DEFAULT_FEEDS;

  const items: NewsItem[] = [];
  for (const url of urls) {
    try {
      const entries = await fetchFeed(url);
      let added = 0;
      for (const entry of entries) {
        const title = entry.title ? stripHtml(entry.title) : "";
        const rawDescription =
          (entry.contentSnippet as string | undefined) ??
          (entry.content as string | undefined) ??
          (entry.summary as string | undefined) ??
          "";
        if (!title || !entry.link) continue;
        if (!isRelevant(title, rawDescription)) continue;
        const published = entry.isoDate ?? entry.pubDate ?? null;
        const date = published ? new Date(published) : null;
        if (!date || Number.isNaN(date.getTime())) continue;
        // Google News titles end with " - Publisher"; the <source> tag is cleaner.
        const sourceName =
          (entry.sourceName as string | undefined)?.trim() ||
          new URL(url).hostname.replace(/^www\./, "");
        const cleanTitle = title.replace(/\s+-\s+[^-]{2,40}$/, (m) =>
          /google/i.test(new URL(url).hostname) ? "" : m,
        );
        items.push({
          slug: `${slugify(cleanTitle)}-${hash(entry.link)}`,
          title: cleanTitle,
          excerpt: excerptOf(rawDescription),
          content: null,
          url: entry.link,
          imageUrl: pickImage(entry),
          source: sourceName,
          author:
            typeof entry.creator === "string"
              ? stripHtml(entry.creator)
              : typeof entry.author === "string"
                ? stripHtml(entry.author)
                : null,
          category: inferCategory(cleanTitle, rawDescription),
          publishedAt: date.toISOString(),
        });
        added++;
      }
      console.log(`  ${new URL(url).hostname}: ${added} relevant headlines`);
    } catch (error) {
      console.warn(`  feed failed ${url}: ${(error as Error).message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1_500));
  }

  items.push(...(await fetchNewsApi()));

  // Preserve previously collected real headlines and merge by URL.
  let previous: NewsItem[] = [];
  try {
    previous = JSON.parse(await fs.readFile(OUT, "utf8")) as NewsItem[];
  } catch {
    previous = [];
  }
  const byUrl = new Map<string, NewsItem>();
  for (const item of [...previous, ...items]) {
    if (!item.url) continue;
    // Re-classify stored headlines as the category rules evolve.
    const normalized: NewsItem = {
      ...item,
      category: inferCategory(item.title, item.excerpt ?? ""),
    };
    const existing = byUrl.get(item.url);
    if (!existing || existing.publishedAt < normalized.publishedAt) byUrl.set(item.url, normalized);
  }
  const sorted = [...byUrl.values()]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 240);

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(sorted, null, 2));
  console.log(`✓ data/news.json → ${sorted.length} real headlines (${items.length} fetched this run)`);
}

main().catch((error) => {
  console.error("✗ News ingestion failed:", error);
  process.exit(1);
});
