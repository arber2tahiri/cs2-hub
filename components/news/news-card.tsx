import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NewsImage } from "@/components/news/news-image";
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
  if (variant === "compact") {
    return (
      <Link
        href={`/news/${article.slug}`}
        className={cn(
          "group flex items-start gap-3 border-b border-line/60 py-3 last:border-0",
          className,
        )}
      >
        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-medium leading-snug transition-colors group-hover:text-accent">
            {article.title}
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-wider text-muted">
            {article.source} · {formatRelative(article.publishedAt)}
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
        "card card-hover group flex flex-col overflow-hidden",
        featured && "md:flex-row",
        className,
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden bg-surface",
          featured ? "aspect-[16/9] md:aspect-auto md:w-1/2" : "aspect-[16/9]",
        )}
      >
        {article.imageUrl ? (
          <NewsImage
            src={article.imageUrl}
            alt={article.title}
            className="group-hover:scale-[1.02] group-hover:opacity-100"
          />
        ) : (
          <NewsImage src={null} />
        )}
        <span className="absolute left-3 top-3 rounded bg-bg/80 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-accent backdrop-blur">
          {article.category === "latest" ? "News" : article.category}
        </span>
      </div>
      <div className={cn("flex flex-1 flex-col p-4", featured && "md:justify-center md:p-6")}>
        <h3
          className={cn(
            "font-display font-semibold leading-tight tracking-wide transition-colors group-hover:text-accent",
            featured ? "text-2xl sm:text-3xl" : "line-clamp-2 text-lg",
          )}
        >
          {article.title}
        </h3>
        {article.excerpt && (
          <p className={cn("mt-2 text-sm text-muted", featured ? "line-clamp-3" : "line-clamp-2")}>
            {article.excerpt}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between pt-4 text-[10px] uppercase tracking-wider text-muted">
          <span>
            {article.source} · {formatRelative(article.publishedAt)}
          </span>
          <ArrowUpRight className="h-4 w-4 transition-colors group-hover:text-accent" />
        </div>
      </div>
    </Link>
  );
}
