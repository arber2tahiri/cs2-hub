import Link from "next/link";
import { ArrowRight, Clock3, Newspaper, Rss, Search, ShieldCheck } from "lucide-react";
import { NewsCard } from "@/components/news/news-card";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { NEWS_CATEGORIES } from "@/lib/constants";
import { formatDate, formatRelative } from "@/lib/format";
import { getNews, getNewsStats } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata = { title: "News" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function newsHref(category: string, query: string, page: number): string {
  const params = new URLSearchParams();
  if (category && category !== "latest") params.set("category", category);
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/news?${search}` : "/news";
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const requestedCategory = first(params.category) || "latest";
  const category = NEWS_CATEGORIES.some((entry) => entry.value === requestedCategory)
    ? requestedCategory
    : "latest";
  const query = first(params.q).trim().slice(0, 80);
  const page = Math.max(1, Number(first(params.page) || 1));
  const activeCategory = NEWS_CATEGORIES.find((entry) => entry.value === category);
  const categories = activeCategory?.categories.length ? [...activeCategory.categories] : undefined;

  const [result, stats] = await Promise.all([
    getNews({ categories, search: query || undefined, page, pageSize: 18 }).catch(() => ({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
    })),
    getNewsStats().catch(() => ({ total: 0, sources: 0, lastPublishedAt: null, lastFetchedAt: null })),
  ]);

  const [lead, ...rest] = result.items;
  const showFeature = page === 1 && Boolean(lead);
  const hasNextPage = page < result.pageCount;

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Counter-Strike coverage"
        title="News"
        description="Real CS2 headlines from public RSS feeds and news APIs. Every story keeps its publisher, date and outbound link. No headlines are invented."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface/60 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted">
              <Rss className="h-3.5 w-3.5 text-accent" /> RSS + API
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface/60 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted">
              <Clock3 className="h-3.5 w-3.5 text-accent" />
              {stats.lastFetchedAt ? `Updated ${formatRelative(stats.lastFetchedAt)}` : "Updated on sync"}
            </span>
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-4 text-[11px] text-muted">
        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
          <ShieldCheck className="h-3.5 w-3.5 text-accent" />
          <span className="font-semibold text-ink/90">{stats.total} real headlines</span>
          <span aria-hidden>·</span>
          <span>{stats.sources} publishers</span>
          {stats.lastPublishedAt && (
            <>
              <span aria-hidden>·</span>
              <span>Latest story {formatDate(stats.lastPublishedAt)}</span>
            </>
          )}
        </span>
        <Link href="/about" className="font-semibold text-accent transition-colors hover:text-accent-hover">
          Data sources
        </Link>
      </div>

      <form action="/news" method="get" className="panel mb-4 flex flex-col gap-2 p-3 sm:flex-row">
        {category !== "latest" && <input type="hidden" name="category" value={category} />}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent/70" />
          <input
            name="q"
            defaultValue={query}
            placeholder="Search real headlines or publishers..."
            aria-label="Search news"
            className="h-10 w-full rounded-lg border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-accent/50"
          />
        </div>
        <button type="submit" className={buttonClasses("primary", "md", "h-10")}>
          <Search className="h-4 w-4" /> Search
        </button>
        {(query || category !== "latest") && (
          <Link href="/news" className={buttonClasses("ghost", "md", "h-10 px-3")}>
            Reset
          </Link>
        )}
      </form>

      <nav className="no-scrollbar mb-7 flex gap-1.5 overflow-x-auto pb-1" aria-label="News categories">
        {NEWS_CATEGORIES.map((entry) => (
          <Link
            key={entry.value}
            href={newsHref(entry.value, query, 1)}
            aria-current={category === entry.value ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-200",
              category === entry.value
                ? "border-accent bg-accent text-[#090B10] shadow-[0_0_20px_rgba(255,107,53,0.18)]"
                : "border-line bg-surface/60 text-muted hover:border-accent/40 hover:text-ink",
            )}
          >
            {entry.label}
          </Link>
        ))}
      </nav>

      {result.items.length > 0 ? (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <p>
              <span className="font-bold text-ink">{result.total}</span> stor{result.total === 1 ? "y" : "ies"}
              {query && <> matching &quot;{query}&quot;</>}
            </p>
            <p className="tabular-nums">
              Page {result.page} of {result.pageCount}
            </p>
          </div>

          {showFeature && lead && (
            <div className="mb-6">
              <p className="section-kicker mb-2">Featured story</p>
              <NewsCard article={lead} variant="featured" />
            </div>
          )}

          {rest.length > 0 ? (
            <>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold uppercase tracking-wide">Latest headlines</h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Newest first
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((article) => (
                  <NewsCard key={article.id} article={article} />
                ))}
              </div>
            </>
          ) : (
            showFeature && (
              <p className="rounded-lg border border-line/60 bg-surface/40 px-4 py-6 text-center text-xs text-muted">
                No additional headlines in this view. Try another category or clear the search.
              </p>
            )
          )}

          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            basePath="/news"
            params={{ category: category === "latest" ? "" : category, q: query }}
          />

          {hasNextPage && (
            <div className="mt-4 flex justify-center">
              <Link href={newsHref(category, query, page + 1)} className={buttonClasses("secondary", "md")}>
                Load more stories <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={<Newspaper className="h-5 w-5" />}
          title={query ? "No matching headlines" : "No headlines in this category"}
          description="Headlines are pulled from public RSS feeds and filtered for Counter-Strike relevance. Try another category or a broader search."
          action={
            <Link href="/news" className={buttonClasses("secondary", "sm")}>
              View all news
            </Link>
          }
        />
      )}

      <p className="mt-8 border-t border-line/60 pt-4 text-[11px] leading-relaxed text-muted">
        Headlines, excerpts and images belong to their respective publishers and are shown for discovery only.
        Open a story to read the full article on the publisher&apos;s site. Sources refresh through the RSS/API
        pipeline and a daily sync job.
      </p>
    </div>
  );
}
