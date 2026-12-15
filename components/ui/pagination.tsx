import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function buildHref(basePath: string, params: Record<string, string | string[] | undefined>, page: number) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (!value || key === "page") continue;
    if (Array.isArray(value)) value.forEach((v) => search.append(key, v));
    else search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({
  page,
  pageCount,
  basePath,
  params = {},
  className,
}: {
  page: number;
  pageCount: number;
  basePath: string;
  params?: Record<string, string | string[] | undefined>;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const pages: Array<number | "…"> = [];
  const push = (value: number | "…") => pages.push(value);
  const windowStart = Math.max(1, page - 2);
  const windowEnd = Math.min(pageCount, page + 2);
  if (windowStart > 1) {
    push(1);
    if (windowStart > 2) push("…");
  }
  for (let i = windowStart; i <= windowEnd; i++) push(i);
  if (windowEnd < pageCount) {
    if (windowEnd < pageCount - 1) push("…");
    push(pageCount);
  }

  return (
    <nav className={cn("mt-8 flex items-center justify-center gap-1.5", className)} aria-label="Pagination">
      <Link
        href={buildHref(basePath, params, Math.max(1, page - 1))}
        aria-disabled={page <= 1}
        className={cn(
          "inline-flex h-9 items-center gap-1 rounded-lg border border-line px-3 text-xs font-semibold text-muted transition-colors hover:border-accent/40 hover:text-ink",
          page <= 1 && "pointer-events-none opacity-40",
        )}
      >
        <ChevronLeft className="h-4 w-4" /> Prev
      </Link>
      {pages.map((value, index) =>
        value === "…" ? (
          <span key={`gap-${index}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={value}
            href={buildHref(basePath, params, value)}
            aria-current={value === page ? "page" : undefined}
            className={cn(
              "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors",
              value === page
                ? "border-accent bg-accent text-[#0B0E13]"
                : "border-line text-muted hover:border-accent/40 hover:text-ink",
            )}
          >
            {value}
          </Link>
        ),
      )}
      <Link
        href={buildHref(basePath, params, Math.min(pageCount, page + 1))}
        aria-disabled={page >= pageCount}
        className={cn(
          "inline-flex h-9 items-center gap-1 rounded-lg border border-line px-3 text-xs font-semibold text-muted transition-colors hover:border-accent/40 hover:text-ink",
          page >= pageCount && "pointer-events-none opacity-40",
        )}
      >
        Next <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  );
}
