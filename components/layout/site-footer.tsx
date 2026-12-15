import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ATTRIBUTION, SITE } from "@/lib/constants";

const columns = [
  {
    title: "Competition",
    links: [
      { href: "/matches", label: "Matches" },
      { href: "/calendar", label: "Calendar" },
      { href: "/tournaments", label: "Tournaments" },
      { href: "/rankings", label: "World Rankings" },
    ],
  },
  {
    title: "Database",
    links: [
      { href: "/teams", label: "Teams" },
      { href: "/players", label: "Players" },
      { href: "/news", label: "News" },
      { href: "/search", label: "Search" },
    ],
  },
  {
    title: "Your account",
    links: [
      { href: "/favorites", label: "Favorites" },
      { href: "/notifications", label: "Notifications" },
      { href: "/profile", label: "Profile & settings" },
      { href: "/register", label: "Create account" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line/70 bg-surface/40 pb-20 md:pb-0">
      <div className="container-page py-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              {SITE.tagline} Live scores, fixtures, tournaments, rankings and news — built for the
              Counter-Strike community.
            </p>
            <p className="mt-4 text-[11px] text-muted/80">
              Independent project. Not affiliated with Valve Corporation.
            </p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <p className="label mb-3">{column.title}</p>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted transition-colors hover:text-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl border border-line/60 bg-bg/40 p-4 text-[11px] leading-relaxed text-muted">
          <p className="mb-1 font-semibold uppercase tracking-wider text-muted">Data attribution</p>
          <p>
            Team, player, tournament and match data is sourced from{" "}
            <a
              href={ATTRIBUTION.liquipedia.url}
              target="_blank"
              rel="noreferrer"
              className="text-ink/70 underline decoration-line underline-offset-2 hover:text-accent"
            >
              Liquipedia
            </a>{" "}
            under {ATTRIBUTION.liquipedia.license}. World rankings come from the{" "}
            <a
              href={ATTRIBUTION.valve.url}
              target="_blank"
              rel="noreferrer"
              className="text-ink/70 underline decoration-line underline-offset-2 hover:text-accent"
            >
              Valve Regional Standings
            </a>
            . Live scores and per-map statistics require an optional{" "}
            <a
              href={ATTRIBUTION.pandascore.url}
              target="_blank"
              rel="noreferrer"
              className="text-ink/70 underline decoration-line underline-offset-2 hover:text-accent"
            >
              PandaScore
            </a>{" "}
            token; when it is not configured the interface says so instead of inventing values.
          </p>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-line/60 pt-5 text-[11px] text-muted sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {SITE.name}. Built as a full-stack portfolio project.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-accent">
              About & data
            </Link>
            <Link href="/api/health" className="inline-flex items-center gap-1 hover:text-accent">
              API status <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
