import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { NewsImage } from "@/components/news/news-image";
import { newsCategoryLabel } from "@/lib/constants";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { NewsArticle } from "@/lib/db/schema";

export function NewsCard({
  article,
  variant = "default",
  className,
}: {
  article: NewsArticle;
  variant?: "default" | "featured" | "compact";
  className?: string;
}) {
  const label = newsCategoryLabel(article.category);

  if (variant === "compact") {
    return (
      <Link
        href={`/news/${article.slug}`}
        className={cn(
          "group flex items-start gap-3 border-b border-line/60 py-3 last:border-0",
          className,
        )}
      >
        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent transition-transform group-hover:scale-150" />
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-medium leading-snug transition-colors group-hover:text-accent">
            {article.title}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted">
            <span className="text-accent/80">{label}</span>
            <span aria-hidden>·</span>
            {article.source}
            <span aria-hidden>·</span>
            {formatRelative(article.publishedAt)}
          </p>
        </div>
      </Link>
    );
  }

  const featured = variant === "featured";

  return (
    <Link
      href={`/news/${article.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border border-line bg-card transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-card",
        featured && "md:flex-row",
        className,
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden bg-surface",
          featured ? "aspect-[16/10] md:aspect-auto md:w-[48%] md:min-h-[280px]" : "aspect-[16/9]",
        )}
      >
        <NewsImage
          src={article.imageUrl}
          alt={article.title}
          className="opacity-90 transition duration-500 group-hover:scale-[1.04] group-hover:opacity-100"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" aria-hidden />
        <span className="absolute left-3 top-3 rounded-md border border-accent/30 bg-black/70 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-accent backdrop-blur">
          {label}
        </span>
        {featured && (
          <span className="absolute bottom-3 left-3 rounded-md border border-line bg-black/70 px-2 py-1 text-[9px] font-bold uppercase tracking-widest text-ink backdrop-blur">
            Featured
          </span>
        )}
      </div>

      <div className={cn("flex flex-1 flex-col p-5", featured && "md:justify-center md:p-7")}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
          <span className="text-accent">{article.source}</span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1 normal-case tracking-normal">
            <Clock3 className="h-3 w-3" /> {formatRelative(article.publishedAt)}
          </span>
        </div>

        <h3
          className={cn(
            "mt-2.5 font-display font-semibold leading-tight tracking-wide text-ink transition-colors group-hover:text-accent",
            featured ? "text-2xl sm:text-3xl" : "line-clamp-2 text-lg",
          )}
        >
          {article.title}
        </h3>

        {article.excerpt && (
          <p className={cn("mt-2 text-sm leading-relaxed text-muted", featured ? "line-clamp-3" : "line-clamp-2")}>
            {article.excerpt}
          </p>
        )}

        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[10px] font-bold uppercase tracking-wider text-muted transition-colors group-hover:text-accent">
          Read story <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
