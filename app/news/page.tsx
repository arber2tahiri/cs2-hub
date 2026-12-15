import Link from "next/link";
import { Newspaper, Rss } from "lucide-react";
import { NewsCard } from "@/components/news/news-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { NEWS_CATEGORIES } from "@/lib/constants";
import { getNews } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata = { title: "News" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const category = first(params.category) || "latest";
  const page = Math.max(1, Number(first(params.page) || 1));

  const result = await getNews({
    category: category === "latest" ? undefined : category,
    page,
    pageSize: 18,
  }).catch(() => ({ items: [], total: 0, page: 1, pageCount: 1 }));

  const [lead, ...rest] = result.items;
  const showFeature = page === 1 && Boolean(lead);

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Coverage"
        title="News"
        description="Headlines from real esports publishers. Every story links to its original source; CS2 HUB never republishes full articles."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface/50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
            <Rss className="h-3.5 w-3.5 text-accent" /> RSS aggregated
          </span>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        {NEWS_CATEGORIES.map((entry) => (
          <Link
            key={entry.value}
            href={entry.value === "latest" ? "/news" : `/news?category=${entry.value}`}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              category === entry.value
                ? "border-accent bg-accent text-[#0B0E13]"
                : "border-line bg-surface/50 text-muted hover:border-accent/40 hover:text-ink",
            )}
          >
            {entry.label}
          </Link>
        ))}
      </div>

      {result.items.length > 0 ? (
        <>
          {showFeature && lead && (
            <div className="mb-6">
              <NewsCard article={lead} variant="featured" />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(showFeature ? rest : result.items).map((article) => (
              <NewsCard key={article.id} article={article} />
            ))}
          </div>
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            basePath="/news"
            params={{ category: category === "latest" ? "" : category }}
          />
        </>
      ) : (
        <EmptyState
          icon={<Newspaper className="h-5 w-5" />}
          title="No headlines in this category"
          description="Try another category. Headlines are pulled from public RSS feeds and filtered for Counter-Strike relevance."
          action={
            <Link href="/news" className="text-xs font-semibold text-accent hover:text-accent-hover">
              View all news
            </Link>
          }
        />
      )}

      <p className="mt-8 text-[11px] text-muted">
        Headlines, excerpts and images belong to their respective publishers and are shown for discovery only.
        Clicking a story opens the original article on the publisher&apos;s site.
      </p>
    </div>
  );
}

