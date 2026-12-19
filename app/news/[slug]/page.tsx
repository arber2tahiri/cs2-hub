import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const revalidate = 60;
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ExternalLink,
  Newspaper,
  UserRound,
} from "lucide-react";
import { NewsImage } from "@/components/news/news-image";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EntityImage, PlayerAvatar } from "@/components/ui/entity-image";
import { getNewsBySlug } from "@/lib/queries";
import { newsCategoryLabel } from "@/lib/constants";
import { formatDateTime, formatRelative } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getNewsBySlug(slug).catch(() => null);
  if (!article) notFound();
  return {
    title: article.title,
    description: article.excerpt ?? `${article.title} â€” ${article.source}.`,
  };
}

export default async function NewsArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getNewsBySlug(slug);
  if (!article) notFound();

  let host = article.source;
  try {
    host = new URL(article.url).hostname.replace(/^www\./, "");
  } catch {
    // keep source name
  }

  return (
    <div className="container-page py-8">
      <Link
        href="/news"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> All news
      </Link>

      <article className="mx-auto max-w-4xl">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone="accent">{newsCategoryLabel(article.category)}</Badge>
          <Badge tone="muted">{article.source}</Badge>
        </div>

        <h1 className="text-balance font-display text-3xl font-bold leading-tight tracking-wide sm:text-4xl lg:text-5xl">
          {article.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Newspaper className="h-3.5 w-3.5" /> {article.source}
          </span>
          {article.author && (
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="h-3.5 w-3.5" /> {article.author}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" /> {formatDateTime(article.publishedAt)}
          </span>
          <span>{formatRelative(article.publishedAt)}</span>
        </div>

        <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-xl border border-line bg-surface">
          <NewsImage src={article.imageUrl} alt={article.title} />
        </div>

        <div className="prose-cs2 mt-8">
          {article.excerpt ? (
            <p className="text-base leading-relaxed text-ink/85">{article.excerpt}</p>
          ) : (
            <p className="text-sm text-muted">
              This publisher only provides a headline in its feed. Open the original article for the full story.
            </p>
          )}
        </div>

        <div className="mt-8 rounded-xl border border-accent/30 bg-accent-muted/40 p-5">
          <p className="text-sm font-semibold">Continue reading on {host}</p>
          <p className="mt-1 text-xs text-muted">
            CS2 HUB links out to the original publisher and does not reproduce copyrighted article bodies.
          </p>
          <a
            href={article.url}
            target="_blank"
            rel="noreferrer noopener"
            className={buttonClasses("primary", "md", "mt-4")}
          >
            Read full story <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        {(article.relatedTeams.length > 0 || article.relatedPlayers.length > 0) && (
          <section className="mt-8 rounded-xl border border-line bg-surface/40 p-5">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">
              Related teams &amp; players
            </h2>
            <div className="flex flex-wrap gap-2">
              {article.relatedTeams.map((team) => (
                <Link
                  key={team.id}
                  href={`/teams/${team.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-semibold hover:border-accent/40 hover:text-accent"
                >
                  <EntityImage src={team.logoUrl} alt={team.name} size={18} />
                  {team.name}
                </Link>
              ))}
              {article.relatedPlayers.map((player) => (
                <Link
                  key={player.id}
                  href={`/players/${player.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-semibold hover:border-accent/40 hover:text-accent"
                >
                  <PlayerAvatar src={player.avatarUrl} name={player.nickname} size={18} />
                  {player.nickname}
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-line/60 pt-4 text-[11px] text-muted">
          <span>Published by {article.source}</span>
          <a
            href={article.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 hover:text-accent"
          >
            Original URL <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </article>

      {article.related.length > 0 && (
        <section className="mx-auto mt-14 max-w-6xl">
          <h2 className="mb-4 font-display text-xl font-semibold uppercase tracking-wide">Related headlines</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {article.related.map((item) => (
              <Link
                key={item.slug}
                href={`/news/${item.slug}`}
                className="card card-hover flex items-center gap-3 p-3"
              >
                <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md border border-line bg-surface">
                  <NewsImage src={item.imageUrl} />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-xs font-semibold leading-snug">{item.title}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-muted">
                    {item.source} Â· {formatRelative(item.publishedAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

