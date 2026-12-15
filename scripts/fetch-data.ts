/**
 * Real-data snapshot pipeline.
 *
 * Sources (all accessed through their public APIs, with attribution):
 *  - Liquipedia Counter-Strike wiki (CC-BY-SA 3.0)
 *      • Valve Regional Standings page (official VRS points + rosters)
 *      • Liquipedia:Matches ticker (real fixtures / results)
 *      • S-Tier & A-Tier tournament listings
 *      • Team and player pages (infobox data)
 *  - All images are cached locally into public/media for offline-first PWA use.
 *
 * Rate-limit compliance:
 *  - action=parse: max 1 request / 30 s
 *  - action=query: max 1 request / 2 s
 *  - custom project User-Agent with contact details
 *
 * Usage: npm run data:fetch
 */
import fs from "node:fs/promises";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import * as cheerio from "cheerio";

loadEnv({ path: ".env.local" });
loadEnv();

const API = "https://liquipedia.net/counterstrike/api.php";
const UA =
  process.env.LIQUIPEDIA_USER_AGENT ??
  "CS2HUB/1.0 (educational university project; contact@example.com)";
const NOW = new Date();
const OUT_DIR = path.join(process.cwd(), "data");
const PUBLIC_DIR = path.join(process.cwd(), "public", "media");
const RAW_DIR = path.join(process.cwd(), ".data", "raw");
const TODAY = NOW.toISOString().slice(0, 10);
const TOP_TEAMS = 30;

type PlayerSeed = {
  slug: string;
  nickname: string;
  fullName: string | null;
  country: string | null;
  countryCode: string | null;
  avatarUrl: string | null;
  teamSlug: string | null;
  role: string | null;
  birthDate: string | null;
  bio: string | null;
  sourceUrl: string;
};

type TeamSeed = {
  slug: string;
  name: string;
  tag: string | null;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  logoUrl: string | null;
  website: string | null;
  description: string | null;
  foundedYear: number | null;
  coach: string | null;
  worldRank: number | null;
  rankingPoints: number | null;
  sourceUrl: string | null;
};

type TournamentSeed = {
  slug: string;
  name: string;
  organizer: string | null;
  tier: string | null;
  status: "upcoming" | "ongoing" | "completed";
  startDate: string | null;
  endDate: string | null;
  prizePoolUsd: number | null;
  location: string | null;
  teamCount: number | null;
  logoUrl: string | null;
  winner: string | null;
  runnerUp: string | null;
  sourceUrl: string;
};

type MatchSeed = {
  externalId: string;
  slug: string;
  status: "upcoming" | "completed" | "pending";
  startsAt: string;
  format: string;
  teamASlug: string;
  teamBSlug: string;
  teamAName: string;
  teamBName: string;
  scoreA: number | null;
  scoreB: number | null;
  tournamentName: string | null;
  tournamentSlug: string | null;
  stage: string | null;
  sourceUrl: string | null;
};

type RankingSeed = {
  teamSlug: string;
  rank: number;
  points: number | null;
  region: string | null;
  previousRank: number | null;
  change: number | null;
  rankingDate: string;
};

let lastParse = 0;
let lastQuery = 0;

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rateLimit(kind: "parse" | "query") {
  const min = kind === "parse" ? 31_000 : 2_100;
  const last = kind === "parse" ? lastParse : lastQuery;
  const wait = min - (Date.now() - last);
  if (wait > 0) await sleep(wait);
  if (kind === "parse") lastParse = Date.now();
  else lastQuery = Date.now();
}

async function getJson<T>(params: Record<string, string>, kind: "parse" | "query"): Promise<T> {
  await rateLimit(kind);
  const url = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": UA,
          "Accept-Encoding": "gzip",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      return (await res.json()) as T;
    } catch (error) {
      if (attempt === 3) throw error;
      console.warn(`  retry ${attempt + 1}/3:`, (error as Error).message);
      await sleep(5_000 * (attempt + 1));
    }
  }
  throw new Error("unreachable");
}

async function parsePage(page: string) {
  const rawPath = path.join(RAW_DIR, `${page.replace(/[^a-z0-9]+/gi, "_")}.html`);
  if (process.env.REFETCH !== "1") {
    try {
      const cached = await fs.readFile(rawPath, "utf8");
      if (cached.length > 1000) {
        console.log(`  (cached) ${page}`);
        return cached;
      }
    } catch {
      // no cache yet
    }
  }
  const data = await getJson<{ parse: { text: string; title: string } }>(
    { action: "parse", page, prop: "text" },
    "parse",
  );
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.writeFile(rawPath, data.parse.text);
  return data.parse.text;
}

async function fetchWikitext(titles: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (let i = 0; i < titles.length; i += 50) {
    const chunk = titles.slice(i, i + 50);
    const data = await getJson<{
      query: {
        pages: Array<{
          title: string;
          missing?: boolean;
          revisions?: Array<{ slots: { main: { content: string } } }>;
        }>;
      };
    }>(
      {
        action: "query",
        titles: chunk.join("|"),
        prop: "revisions",
        rvprop: "content",
        rvslots: "main",
        redirects: "1",
      },
      "query",
    );
    for (const page of data.query.pages ?? []) {
      const content = page.revisions?.[0]?.slots?.main?.content;
      if (content) out[page.title] = content;
    }
  }
  return out;
}

const COUNTRY_CODES: Record<string, string> = {
  Argentina: "AR", Australia: "AU", Austria: "AT", Belgium: "BE", Brazil: "BR",
  Bulgaria: "BG", Canada: "CA", Chile: "CL", China: "CN", Colombia: "CO",
  Croatia: "HR", Czechia: "CZ", "Czech Republic": "CZ", Denmark: "DK", Egypt: "EG",
  Estonia: "EE", Europe: "EU", Finland: "FI", France: "FR", Germany: "DE",
  Greece: "GR", HongKong: "HK", "Hong Kong": "HK", Hungary: "HU", India: "IN",
  Indonesia: "ID", Iraq: "IQ", Ireland: "IE", Israel: "IL", Italy: "IT",
  Japan: "JP", Jordan: "JO", Kazakhstan: "KZ", Korea: "KR", "South Korea": "KR",
  Kosovo: "XK", Latvia: "LV", Lebanon: "LB", Lithuania: "LT", Malaysia: "MY",
  Mexico: "MX", Moldova: "MD", Mongolia: "MN", Montenegro: "ME", Morocco: "MA",
  Netherlands: "NL", "New Zealand": "NZ", Nigeria: "NG", "North Macedonia": "MK",
  Norway: "NO", Peru: "PE", Philippines: "PH", Poland: "PL", Portugal: "PT",
  Romania: "RO", Russia: "RU", Serbia: "RS", Singapore: "SG", Slovakia: "SK",
  Slovenia: "SI", "South Africa": "ZA", Spain: "ES", Sweden: "SE",
  Switzerland: "CH", Taiwan: "TW", Thailand: "TH", Tunisia: "TN", Turkey: "TR",
  Türkiye: "TR", Ukraine: "UA", "United Arab Emirates": "AE", "United Kingdom": "GB",
  "United States": "US", Uruguay: "UY", Uzbekistan: "UZ", Vietnam: "VN", World: "WW",
};

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function stripWiki(value: string): string {
  return value
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/\{\{Flag\|[^}]*\}\}/gi, "")
    .replace(/\{\{Team\|([^}]*)\}\}/gi, "$1")
    .replace(/\{\{nowrap\|([^}]*)\}\}/gi, "$1")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractInfobox(wikitext: string, name: string): Record<string, string> {
  const start = wikitext.indexOf(`{{Infobox ${name}`);
  if (start === -1) return {};
  const block = wikitext.slice(start, wikitext.indexOf("\n}}", start) + 3);
  const params: Record<string, string> = {};
  const lines = block.split("\n");
  let current = "";
  for (const line of lines) {
    const m = line.match(/^\|\s*([a-z0-9_]+)\s*=\s*(.*)$/i);
    if (m) {
      if (current) params[current] = params[current]?.trim() ?? "";
      current = m[1].toLowerCase();
      params[current] = m[2];
    } else if (current) {
      params[current] += `\n${line}`;
    }
  }
  return params;
}

function firstParagraph(wikitext: string): string | null {
  const body = wikitext.replace(/\{\{Infobox [\s\S]*?\n\}\}/, "");
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("'''") && line.length > 40) {
      return stripWiki(line).slice(0, 700);
    }
  }
  return null;
}

function upscaleLogo(src: string, width: number): string {
  if (!src) return "";
  const absolute = src.startsWith("http") ? src : `https://liquipedia.net${src}`;
  return absolute.replace(/\/(\d+)px-/, `/${width}px-`);
}

function inferRegion(region: string | undefined, country: string | undefined): string | null {
  if (!region) return null;
  const r = region.toLowerCase();
  if (["eu", "europe"].includes(r)) return "Europe";
  if (["am", "americas", "na", "north america"].includes(r)) return "Americas";
  if (["as", "asia"].includes(r)) return "Asia";
  if (["sa", "south america"].includes(r)) return "South America";
  if (["oce", "oceania"].includes(r)) return "Oceania";
  return region;
}

function parseLiquipediaDate(raw: string, fallbackYear?: number): { start: string | null; end: string | null } {
  const clean = raw.replace(/[–—−]/g, "-").replace(/\s+/g, " ").trim();
  if (!clean || /tbd/i.test(clean)) return { start: null, end: null };
  const months: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7,
    sep: 8, oct: 9, nov: 10, dec: 11,
  };
  const yearMatch = clean.match(/(20\d{2})/);
  const year = yearMatch ? Number(yearMatch[1]) : fallbackYear;
  if (!year) return { start: null, end: null };

  const chunks = clean.split(" - ").map((s) => s.trim());
  const parseOne = (part: string, defaultMonth?: number): string | null => {
    const full = part.match(/([A-Za-z]{3,9})\s+(\d{1,2}),?\s*(20\d{2})?/);
    if (full) {
      const m = months[full[1].slice(0, 3).toLowerCase()];
      if (m === undefined) return null;
      const y = full[3] ? Number(full[3]) : year;
      return `${y}-${String(m + 1).padStart(2, "0")}-${String(Number(full[2])).padStart(2, "0")}`;
    }
    const dayOnly = part.match(/^(\d{1,2})(?:,\s*(20\d{2}))?$/);
    if (dayOnly && defaultMonth !== undefined) {
      const y = dayOnly[2] ? Number(dayOnly[2]) : year;
      return `${y}-${String(defaultMonth + 1).padStart(2, "0")}-${String(Number(dayOnly[1])).padStart(2, "0")}`;
    }
    return null;
  };

  if (chunks.length === 1) {
    const single = parseOne(chunks[0]);
    return { start: single, end: single };
  }
  const firstMonthMatch = chunks[0].match(/([A-Za-z]{3,9})/);
  const firstMonth = firstMonthMatch ? months[firstMonthMatch[1].slice(0, 3).toLowerCase()] : undefined;
  const start = parseOne(chunks[0]);
  const end = parseOne(chunks[chunks.length - 1], firstMonth);
  return { start, end };
}

function statusFromDates(start: string | null, end: string | null): "upcoming" | "ongoing" | "completed" {
  if (!start && !end) return "upcoming";
  if (start && start > TODAY) return "upcoming";
  if (end && end < TODAY) return "completed";
  if (start && start <= TODAY && (!end || end >= TODAY)) return "ongoing";
  return "upcoming";
}

const teamNameAliases: Record<string, string> = {
  "NAVI Junior": "Natus Vincere Junior",
  "NAVI": "Natus Vincere",
  "Vitality": "Team Vitality",
  "Spirit": "Team Spirit",
  "MongolZ": "The MongolZ",
  "Falcons": "Team Falcons",
  "Liquid": "Team Liquid",
  "FaZe": "FaZe Clan",
  "VP": "Virtus.pro",
  "Aurora": "Aurora Gaming",
};

function canonicalTeamName(name: string): string {
  const clean = name.replace(/\s+/g, " ").trim();
  return teamNameAliases[clean] ?? clean;
}

type Downloaded = { [key: string]: string | null };

async function downloadImage(
  url: string,
  folder: string,
  slug: string,
  downloaded: Downloaded,
): Promise<string | null> {
  if (!url) return null;
  const key = `${folder}/${slug}`;
  if (key in downloaded) return downloaded[key];
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://liquipedia.net/counterstrike/" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get("content-type") ?? "image/png";
    const ext = contentType.includes("svg")
      ? "svg"
      : contentType.includes("webp")
        ? "webp"
        : contentType.includes("jpeg")
          ? "jpg"
          : "png";
    const dir = path.join(PUBLIC_DIR, folder);
    await fs.mkdir(dir, { recursive: true });
    const buffer = Buffer.from(await res.arrayBuffer());
    const filename = `${slug}.${ext}`;
    await fs.writeFile(path.join(dir, filename), buffer);
    downloaded[key] = `/media/${folder}/${filename}`;
    return downloaded[key];
  } catch (error) {
    console.warn(`  image failed ${folder}/${slug}: ${(error as Error).message}`);
    downloaded[key] = null;
    return null;
  }
}

async function fetchImageUrls(filenames: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const unique = [...new Set(filenames.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 40) {
    const chunk = unique.slice(i, i + 40);
    const data = await getJson<{
      query: {
        pages: Array<{
          title: string;
          imageinfo?: Array<{ thumburl?: string; url?: string }>;
        }>;
      };
    }>(
      {
        action: "query",
        titles: chunk.map((f) => `File:${f}`).join("|"),
        prop: "imageinfo",
        iiprop: "url",
        iiurlwidth: "480",
      },
      "query",
    );
    for (const page of data.query.pages ?? []) {
      const info = page.imageinfo?.[0];
      const filename = page.title.replace(/^File:/, "").replace(/_/g, " ");
      if (info?.thumburl || info?.url) out[filename] = info.thumburl ?? info.url!;
    }
  }
  return out;
}

async function main() {
  console.log("CS2 HUB · real data snapshot");
  console.log("Source: Liquipedia (CC-BY-SA 3.0) · Valve Regional Standings");
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(PUBLIC_DIR, { recursive: true });

  // ── 1. Rankings (current + previous) ──────────────────────────────────────
  console.log("\n[1/6] Valve Regional Standings...");
  const rankingsHtml = await parsePage("Valve Regional Standings");
  const $r = cheerio.load(rankingsHtml);

  const dates: { date: string; current: boolean }[] = [];
  $r("a[href*='Valve_Regional_Standings/20']").each((_, el) => {
    const href = $r(el).attr("href") ?? "";
    const date = href.match(/(20\d{2}-\d{2}-\d{2})/)?.[1];
    if (date) dates.push({ date, current: false });
  });
  dates.sort((a, b) => b.date.localeCompare(a.date));
  const currentRankingDate =
    $r("a.mw-selflink b").first().text().trim() ||
    $r("a.mw-selflink").first().text().trim() ||
    dates[0]?.date ||
    TODAY;
  const prevDate = dates.find((d) => d.date < currentRankingDate)?.date;
  console.log(`  current ${currentRankingDate}, previous ${prevDate ?? "n/a"}`);

  const teamMeta = new Map<
    string,
    {
      name: string;
      rank: number;
      points: number | null;
      region: string | null;
      logo: string;
      pageTitle: string;
      roster: Array<{ nickname: string; country: string | null; pageTitle: string | null }>;
    }
  >();

  const parseVrs = (html: string) => {
    const $ = cheerio.load(html);
    const rows: Array<{
      name: string; rank: number; points: number | null; region: string | null;
      logo: string; pageTitle: string; roster: Array<{ nickname: string; country: string | null; pageTitle: string | null }>;
    }> = [];
    $("table.table2__table")
      .first()
      .find("tr")
      .each((_, row) => {
        const $row = $(row);
        if (!$row.find(".team-template-team-standard").length) return;
        const cells = $row.find("> td");
        if (cells.length < 4) return;
        const rank = Number($(cells[0]).text().trim());
        if (!rank) return;
        const points = Number($(cells[1]).text().replace(/[^\d.]/g, ""));
        const $team = $row.find(".team-template-text a").first();
        const name = $team.text().trim() || $row.find(".team-template-text").text().trim();
        if (!name) return;
        const logo = upscaleLogo($row.find(".team-template-image-icon img").first().attr("src") ?? "", 160);
        const region = $(cells[3]).text().trim() || null;
        const roster: Array<{ nickname: string; country: string | null; pageTitle: string | null }> = [];
        $row.find(".block-player").each((__, player) => {
          const $p = $(player);
          const nickname = $p.find(".name").text().trim();
          if (!nickname) return;
          const country = $p.find(".flag img").attr("alt") ?? null;
          roster.push({
            nickname,
            country,
            pageTitle: $p.find("a").first().attr("title") ?? nickname,
          });
        });
        rows.push({ name, rank, points: Number.isFinite(points) ? points : null, region, logo, pageTitle: $team.attr("title") ?? name, roster });
      });
    return rows;
  };

  const currentRows = parseVrs(rankingsHtml);
  const prevRows = prevDate
    ? parseVrs(await parsePage(`Valve Regional Standings/${prevDate}`))
    : [];
  const prevRanks = new Map(prevRows.map((r) => [slugify(r.name), r.rank]));

  for (const row of currentRows) {
    const slug = slugify(row.name);
    const existing = teamMeta.get(slug);
    if (existing && existing.rank <= row.rank) continue;
    teamMeta.set(slug, { ...row, roster: row.roster.length ? row.roster : existing?.roster ?? [] });
  }
  const rankedTeams = [...teamMeta.values()].filter((t) => t.rank <= 100);
  console.log(`  ${rankedTeams.length} ranked teams, ${currentRows.length} rows`);

  // ── 2. Matches ticker ────────────────────────────────────────────────────
  console.log("\n[2/6] Match ticker...");
  const matchesHtml = await parsePage("Liquipedia:Matches");
  const $m = cheerio.load(matchesHtml);
  const matches: MatchSeed[] = [];
  const tickerTeams = new Map<string, { name: string; logo: string; pageTitle: string }>();
  const tickerTournaments = new Map<string, { name: string; pageTitle: string; logo: string }>();

  $m(".match-ticker-card").each((_, card) => {
    const $card = $m(card);
    const timestamp = Number($card.attr("data-match-timestamp"));
    if (!timestamp) return;
    const opponents = $card.find(".match-ticker-card__opponent");
    if (opponents.length < 2) return;
    const readTeam = (index: number) => {
      const $op = opponents.eq(index);
      const name = $op.find(".team-name").first().text().trim() || $op.find(".name").text().trim();
      const logo = upscaleLogo($op.find("img").first().attr("src") ?? "", 160);
      const pageTitle = $op.find("a").first().attr("title") ?? name;
      const scoreText = $op.find(".match-ticker-card__opponent-score").text().trim();
      const score = scoreText ? Number(scoreText) : null;
      return { name: canonicalTeamName(name), logo, pageTitle, score: Number.isFinite(score) ? score : null };
    };
    const a = readTeam(0);
    const b = readTeam(1);
    if (!a.name || !b.name) return;
    if (/^tbd$/i.test(a.name) || /^tbd$/i.test(b.name)) return;

    const tournamentName = $card.find(".match-ticker-card-tournament-name a").text().trim();
    const tournamentHref = $card.find(".match-ticker-card-tournament-name a").attr("href") ?? "";
    const tournamentPageTitle =
      $card.find(".match-ticker-card-tournament-name a").attr("title") ??
      tournamentHref.replace("/counterstrike/", "").replace(/#.*/, "");
    const tournamentLogo = upscaleLogo($card.find(".league-icon-small-image img").first().attr("src") ?? "", 100);

    const header =
      $card.find(".match-ticker-card__header > div").first().text().replace(/\s+/g, " ").trim() ||
      $card.find(".match-ticker-card__header").text().replace(/\s+/g, " ").trim();
    const format = header.match(/Bo\s?([135])/i)?.[0]?.replace(/\s/g, "").toLowerCase() ?? "bo3";
    const stage =
      header
        .replace(/\s*[-·|]?\s*Bo\s?[135]\s*$/i, "")
        .replace(/\s*[-·|]\s*$/, "")
        .trim() || null;

    const startsAt = new Date(timestamp * 1000);
    const hasScore = a.score !== null || b.score !== null;
    const status: MatchSeed["status"] = hasScore
      ? "completed"
      : startsAt.getTime() > Date.now()
        ? "upcoming"
        : "pending";

    const slugA = slugify(a.name);
    const slugB = slugify(b.name);
    if (!tickerTeams.has(slugA)) tickerTeams.set(slugA, { name: a.name, logo: a.logo, pageTitle: a.pageTitle });
    if (!tickerTeams.has(slugB)) tickerTeams.set(slugB, { name: b.name, logo: b.logo, pageTitle: b.pageTitle });
    let tournamentSlug: string | null = null;
    if (tournamentName) {
      tournamentSlug = slugify(tournamentName);
      if (!tickerTournaments.has(tournamentSlug)) {
        tickerTournaments.set(tournamentSlug, {
          name: tournamentName,
          pageTitle: tournamentPageTitle,
          logo: tournamentLogo,
        });
      }
    }

    matches.push({
      externalId: `ticker-${timestamp}-${slugA}-${slugB}`,
      slug: `${slugA}-vs-${slugB}-${new Date(timestamp * 1000).toISOString().slice(0, 10)}`,
      status,
      startsAt: startsAt.toISOString(),
      format,
      teamASlug: slugA,
      teamBSlug: slugB,
      teamAName: a.name,
      teamBName: b.name,
      scoreA: a.score,
      scoreB: b.score,
      tournamentName: tournamentName || null,
      tournamentSlug,
      stage,
      sourceUrl: tournamentHref ? `https://liquipedia.net${tournamentHref}` : null,
    });
  });
  console.log(`  ${matches.length} matches, ${tickerTeams.size} teams`);
  const validMatches = matches.filter((m) => m.teamASlug !== m.teamBSlug);

  // ── 3. Tournaments ───────────────────────────────────────────────────────
  console.log("\n[3/6] S-Tier / A-Tier tournaments...");
  const tournamentRows: TournamentSeed[] = [];
  const tournamentPages: Array<{ page: string; tier: string }> = [
    { page: "S-Tier Tournaments/Post 2023", tier: "S" },
    { page: "A-Tier Tournaments/Post 2023", tier: "A" },
  ];
  for (const { page, tier } of tournamentPages) {
    let html = "";
    try {
      html = await parsePage(page);
    } catch (error) {
      console.warn(`  ${page} unavailable: ${(error as Error).message}`);
      continue;
    }
    const $ = cheerio.load(html);
    $("tr").each((_, row) => {
      const $row = $(row);
      const $name = $row.find(".column__tournament a").first();
      if (!$name.length) return;
      const name = $name.text().trim();
      if (!name || name.toLowerCase().includes("tbd")) return;
      const cells = $row.find("> td");
      if (cells.length < 8) return;
      const dateText = $(cells[3]).text().trim();
      const { start, end } = parseLiquipediaDate(dateText);
      const prize = Number($(cells[4]).text().replace(/[^\d]/g, "")) || null;
      const location = $(cells[5]).text().replace(/\s+/g, " ").trim() || null;
      const teamCount = Number($(cells[6]).text().replace(/[^\d]/g, "")) || null;
      const winner = $(cells[7]).text().replace(/\s+/g, " ").trim() || null;
      const runnerUp = $(cells[8]).text().replace(/\s+/g, " ").trim() || null;
      const href = $name.attr("href") ?? "";
      const slug = slugify(name);
      if (tournamentRows.some((t) => t.slug === slug)) return;
      const logo = upscaleLogo($row.find(".league-icon-small-image img").first().attr("src") ?? "", 120);
      const year = Number(end?.slice(0, 4) ?? start?.slice(0, 4));
      if (year && (year < 2025 || year > 2029)) return;
      tournamentRows.push({
        slug,
        name,
        organizer: null,
        tier,
        status: statusFromDates(start, end),
        startDate: start,
        endDate: end,
        prizePoolUsd: prize,
        location,
        teamCount,
        logoUrl: logo || null,
        winner,
        runnerUp,
        sourceUrl: href ? `https://liquipedia.net${href}` : "",
      });
    });
    console.log(`  ${tier}-Tier: ${tournamentRows.length} total unique`);
  }

  // Merge tournaments referenced by matches but absent from tier lists.
  for (const [slug, t] of tickerTournaments) {
    if (tournamentRows.some((x) => x.slug === slug)) continue;
    const related = validMatches.filter((m) => m.tournamentSlug === slug);
    if (!related.length) continue;
    const dates = related.map((m) => m.startsAt.slice(0, 10)).sort();
    const startDate = dates[0] ?? null;
    const endDate = dates[dates.length - 1] ?? null;
    tournamentRows.push({
      slug,
      name: t.name,
      organizer: null,
      tier: null,
      status: statusFromDates(startDate, endDate),
      startDate,
      endDate,
      prizePoolUsd: null,
      location: null,
      teamCount: null,
      logoUrl: t.logo || null,
      winner: null,
      runnerUp: null,
      sourceUrl: t.pageTitle ? `https://liquipedia.net/counterstrike/${encodeURIComponent(t.pageTitle.replace(/ /g, "_"))}` : "",
    });
  }

  // ── 4. Team pages ────────────────────────────────────────────────────────
  console.log("\n[4/6] Team pages...");
  const rankedTop = rankedTeams.slice(0, TOP_TEAMS);
  const enrichedSlugs = new Set(rankedTop.map((t) => slugify(t.name)));
  const allTeamPages = new Map<string, string>(); // slug -> page title
  for (const team of rankedTeams) allTeamPages.set(slugify(team.name), team.pageTitle);
  for (const [slug, team] of tickerTeams) {
    if (!allTeamPages.has(slug)) allTeamPages.set(slug, team.pageTitle);
  }
  // Only the top-ranked teams plus ticker opponents get a wiki-page fetch.
  const enrichTitles = [...allTeamPages.entries()]
    .filter(([slug]) => enrichedSlugs.has(slug) || tickerTeams.has(slug))
    .map(([, title]) => title);
  const teamTitles = [...new Set(enrichTitles.filter(Boolean))];
  const teamWikitext = await fetchWikitext(teamTitles);
  console.log(`  fetched ${Object.keys(teamWikitext).length}/${teamTitles.length} pages`);

  const teams: TeamSeed[] = [];
  const teamLogoDownloads: Array<{ slug: string; url: string }> = [];
  for (const [slug, title] of allTeamPages) {
    const meta =
      rankedTeams.find((t) => slugify(t.name) === slug) ??
      (tickerTeams.has(slug)
        ? { name: tickerTeams.get(slug)!.name, logo: tickerTeams.get(slug)!.logo, rank: 0, points: null, region: null }
        : null);
    if (!meta) continue;
    const wiki = teamWikitext[title] ?? teamWikitext[Object.keys(teamWikitext).find((k) => slugify(k) === slugify(title)) ?? ""] ?? "";
    const infobox = wiki ? extractInfobox(wiki, "team") : {};
    const location = stripWiki(infobox.location ?? "") || null;
    const region = inferRegion(infobox.region, location ?? undefined);
    const coach = stripWiki((infobox.coaches ?? infobox.coach ?? "").split("<br>")[0] ?? "") || null;
    const created = infobox.created ?? "";
    const foundedYear = Number(created.match(/(19|20)\d{2}/)?.[0]) || null;
    teams.push({
      slug,
      name: meta.name,
      tag: null,
      country: location,
      countryCode: location ? COUNTRY_CODES[location] ?? null : null,
      region,
      logoUrl: null,
      website: infobox.website ? stripWiki(infobox.website) : null,
      description: wiki ? firstParagraph(wiki) : null,
      foundedYear,
      coach,
      worldRank: meta.rank || null,
      rankingPoints: meta.points,
      sourceUrl: title
        ? `https://liquipedia.net/counterstrike/${encodeURIComponent(title.replace(/ /g, "_"))}`
        : null,
    });
    if (meta.logo) teamLogoDownloads.push({ slug, url: meta.logo });
  }

  // ── 5. Player pages (rosters of ranked teams) ────────────────────────────
  console.log("\n[5/6] Player pages...");
  const rosterPlayers = new Map<
    string,
    { nickname: string; country: string | null; pageTitle: string | null; teamSlug: string; teamRank: number }
  >();
  for (const team of rankedTop) {
    const slug = slugify(team.name);
    team.roster.forEach((p, index) => {
      const key = slugify(p.nickname);
      if (!key) return;
      const existing = rosterPlayers.get(key);
      if (!existing || team.rank < existing.teamRank) {
        rosterPlayers.set(key, {
          nickname: p.nickname,
          country: p.country,
          pageTitle: p.pageTitle,
          teamSlug: slug,
          teamRank: team.rank,
        });
      }
      // Keep order in a synthetic role field below.
      void index;
    });
  }
  const playerEntries = [...rosterPlayers.entries()].slice(0, 160);
  const playerTitles = [...new Set(playerEntries.map(([, p]) => p.pageTitle).filter(Boolean))] as string[];
  const playerWikitext = await fetchWikitext(playerTitles);
  console.log(`  fetched ${Object.keys(playerWikitext).length}/${playerTitles.length} player pages`);

  const players: PlayerSeed[] = [];
  const playerImages = new Map<string, string>();
  for (const [slug, entry] of playerEntries) {
    const title = entry.pageTitle ?? entry.nickname;
    const wiki =
      playerWikitext[title] ??
      playerWikitext[Object.keys(playerWikitext).find((k) => slugify(k) === slugify(title)) ?? ""] ??
      "";
    const infobox = wiki ? extractInfobox(wiki, "player") : {};
    const country = stripWiki(infobox.country ?? "") || entry.country || null;
    const imageName = infobox.image ? stripWiki(infobox.image) : "";
    if (imageName && wiki) playerImages.set(slug, imageName);
    players.push({
      slug,
      nickname: stripWiki(infobox.id ?? "") || entry.nickname,
      fullName: stripWiki(infobox.name ?? "") || null,
      country,
      countryCode: country ? COUNTRY_CODES[country] ?? null : null,
      avatarUrl: null,
      teamSlug: entry.teamSlug,
      role: infobox.roles ? stripWiki(infobox.roles) : null,
      birthDate: /^\d{4}-\d{2}-\d{2}$/.test(stripWiki(infobox.birth_date ?? ""))
        ? stripWiki(infobox.birth_date)
        : null,
      bio: wiki ? firstParagraph(wiki) : null,
      sourceUrl: `https://liquipedia.net/counterstrike/${encodeURIComponent(title.replace(/ /g, "_"))}`,
    });
  }

  // ── 6. Media ─────────────────────────────────────────────────────────────
  console.log("\n[6/6] Caching images...");
  const downloaded: Downloaded = {};
  for (const logo of teamLogoDownloads) {
    const local = await downloadImage(logo.url, "teams", logo.slug, downloaded);
    const team = teams.find((t) => t.slug === logo.slug);
    if (team) team.logoUrl = local;
  }
  for (const t of tournamentRows) {
    if (t.logoUrl) {
      const local = await downloadImage(t.logoUrl, "tournaments", t.slug, downloaded);
      t.logoUrl = local;
    }
  }
  const imageUrls = await fetchImageUrls([...playerImages.values()]);
  for (const [slug, filename] of playerImages) {
    const url = imageUrls[filename];
    const player = players.find((p) => p.slug === slug);
    if (!player) continue;
    player.avatarUrl = url ? await downloadImage(url, "players", slug, downloaded) : null;
  }

  // ── 7. Rankings & output ─────────────────────────────────────────────────
  const rankings: RankingSeed[] = rankedTeams.map((team) => {
    const slug = slugify(team.name);
    const previousRank = prevRanks.get(slug) ?? null;
    return {
      teamSlug: slug,
      rank: team.rank,
      points: team.points,
      region: team.region,
      previousRank,
      change: previousRank !== null ? previousRank - team.rank : null,
      rankingDate: currentRankingDate.slice(0, 10),
    };
  });

  const snapshot = {
    meta: {
      fetchedAt: new Date().toISOString(),
      source: "Liquipedia Counter-Strike wiki",
      sourceUrl: "https://liquipedia.net/counterstrike",
      license: "CC-BY-SA 3.0",
      rankingSource: "Valve Regional Standings (via Liquipedia)",
      rankingDate: currentRankingDate,
      rankingSourceUrl: "https://liquipedia.net/counterstrike/Valve_Regional_Standings",
    },
    teams,
    players,
    tournaments: tournamentRows,
    matches: validMatches,
    rankings,
  };

  await fs.writeFile(path.join(OUT_DIR, "seed.json"), JSON.stringify(snapshot, null, 2));
  console.log(
    `\n✓ data/seed.json → ${teams.length} teams · ${players.length} players · ${tournamentRows.length} tournaments · ${matches.length} matches · ${rankings.length} ranking rows`,
  );
  console.log("Attribution: Liquipedia (CC-BY-SA 3.0) · Valve Regional Standings.");
}

main().catch((error) => {
  console.error("\n✗ Data pipeline failed:", error);
  process.exit(1);
});
