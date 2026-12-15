import Link from "next/link";
import type { Metadata } from "next";

export const revalidate = 60;
import {
  Braces,
  CheckCircle2,
  Database,
  ExternalLink,
  FileWarning,
  Globe2,
  Info,
  Lock,
  Radio,
  RefreshCw,
  Rss,
  Server,
  ShieldCheck,
  Trophy,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ATTRIBUTION } from "@/lib/constants";
import { pandascore } from "@/lib/providers/pandascore";

export const metadata: Metadata = { title: "About & data" };

const STACK = [
  { name: "Next.js 15", detail: "App Router, React Server Components, server actions" },
  { name: "TypeScript", detail: "Strict typing end to end" },
  { name: "PostgreSQL", detail: "Neon in production Â· PGlite for local zero-config" },
  { name: "Drizzle ORM", detail: "Typed schema and idempotent SQL migrations" },
  { name: "Tailwind CSS", detail: "Custom dark design system" },
  { name: "Vitest", detail: "Unit and component tests" },
];

export default function AboutPage() {
  const liveConfigured = pandascore.isConfigured();

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Transparency"
        title="About CS2 HUB"
        description="A premium Counter-Strike 2 esports platform built around one rule: never invent data. Every number is either sourced, labelled with its provider, or explicitly marked unavailable."
        actions={
          <Link href="/matches" className={buttonClasses("primary", "md")}>
            Browse matches
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
            <ShieldCheck className="h-5 w-5 text-accent" /> Data principles
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink/85">
            <Principle>
              <strong>No fabricated teams, players or events.</strong> The database is seeded from a committed
              snapshot generated from Liquipedia pages and public RSS feeds.
            </Principle>
            <Principle>
              <strong>Statistics are provider-only.</strong> K/D/A, ADR, KAST and ratings are written exclusively
              from PandaScore responses. If the provider is not configured or lacks a plan capability, the UI
              says so instead of showing estimates.
            </Principle>
            <Principle>
              <strong>Snapshots are timestamped.</strong> Rankings and event data are point-in-time imports, not a
              live valve feed. Each surface shows its source and last sync time.
            </Principle>
            <Principle>
              <strong>News links out.</strong> Headlines and excerpts come from publisher RSS feeds. CS2 HUB never
              republishes full article bodies.
            </Principle>
          </ul>
        </section>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Radio className="h-4 w-4 text-accent" /> Capability matrix
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              <Capability label="Matches & results (snapshot)" available />
              <Capability label="Tournaments & calendar" available />
              <Capability label="Teams, players & rosters" available />
              <Capability label="Valve world rankings" available />
              <Capability label="News headlines" available />
              <Capability label="Live scores & maps" available={liveConfigured} note="PandaScore" />
              <Capability label="Player statistics" available={liveConfigured} note="PandaScore" />
              <Capability label="Web push notifications" available={false} note="not deployed" />
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Lock className="h-4 w-4 text-accent" /> Accounts & privacy
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Passwords are hashed with bcrypt. Sessions are database-backed, stored in httpOnly SameSite=Lax
              cookies, and revoked when you change your password. We store only your e-mail, display name,
              optional avatar URL, favorites and notification preferences. You can delete everything from your
              profile page.
            </p>
          </section>
        </aside>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
          <Database className="h-5 w-5 text-accent" /> Sources & attribution
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SourceCard
            icon={<Trophy className="h-5 w-5" />}
            name={ATTRIBUTION.liquipedia.name}
            license={ATTRIBUTION.liquipedia.license}
            href={ATTRIBUTION.liquipedia.url}
            description="Teams, players, rosters, tournaments, match ticker and the Valve Regional Standings mirror. Text is available under CC-BY-SA 3.0."
          />
          <SourceCard
            icon={<Globe2 className="h-5 w-5" />}
            name={ATTRIBUTION.valve.name}
            license="Valve"
            href={ATTRIBUTION.valve.url}
            description="Official world ranking points and regional placement, mirrored as a dated snapshot."
          />
          <SourceCard
            icon={<Radio className="h-5 w-5" />}
            name={ATTRIBUTION.pandascore.name}
            license="Commercial API"
            href={ATTRIBUTION.pandascore.url}
            description={
              liveConfigured
                ? "Live matches, map vetoes and detailed player statistics are enabled for this deployment."
                : "Live scores and detailed statistics require a PandaScore token; this deployment runs without one."
            }
          />
          <SourceCard
            icon={<Rss className="h-5 w-5" />}
            name="Esports Insider"
            license="RSS"
            href="https://esportsinsider.com"
            description="Public RSS feed used for Counter-Strike headlines. Full articles remain on the publisher site."
          />
          <SourceCard
            icon={<Rss className="h-5 w-5" />}
            name="Google News"
            license="RSS"
            href="https://news.google.com"
            description="Aggregated public headlines used for wider Counter-Strike coverage, always linked to the publisher."
          />
          <SourceCard
            icon={<Server className="h-5 w-5" />}
            name="Open source stack"
            license="MIT / Apache-2.0"
            href="https://nextjs.org"
            description="Built with Next.js, React, TypeScript, Tailwind CSS, Drizzle ORM and PostgreSQL."
          />
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
            <RefreshCw className="h-5 w-5 text-accent" /> How data is refreshed
          </h2>
          <ol className="mt-4 space-y-3 text-sm text-ink/85">
            <Step n={1}>
              <code className="rounded bg-elevated px-1.5 py-0.5 text-xs">npm run data:fetch</code> fetches
              Liquipedia pages responsibly (custom user-agent, rate limits, on-disk cache) and writes a snapshot.
            </Step>
            <Step n={2}>
              <code className="rounded bg-elevated px-1.5 py-0.5 text-xs">npm run data:news</code> pulls public RSS
              feeds and stores headlines with real URLs and sources.
            </Step>
            <Step n={3}>
              <code className="rounded bg-elevated px-1.5 py-0.5 text-xs">npm run db:seed</code> upserts the
              snapshot into PostgreSQL or the local PGlite database.
            </Step>
            <Step n={4}>
              With a token, the admin console or the cron endpoint runs PandaScore sync for live matches, map
              scores and player statistics â€” and fans out notifications to followers.
            </Step>
          </ol>
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
            <Braces className="h-5 w-5 text-accent" /> Built with
          </h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {STACK.map((item) => (
              <div key={item.name} className="rounded-lg border border-line/60 bg-surface/30 p-3">
                <p className="text-sm font-semibold">{item.name}</p>
                <p className="mt-0.5 text-[11px] text-muted">{item.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="accent">Dark-first design</Badge>
            <Badge tone="muted">Responsive</Badge>
            <Badge tone="muted">PWA installable</Badge>
            <Badge tone="muted">Keyboard search</Badge>
          </div>
        </section>
      </div>

      <section className="mt-8 rounded-xl border border-amber-500/25 bg-amber-500/5 p-5">
        <div className="flex items-start gap-3">
          <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-xs leading-relaxed text-amber-100/80">
            <p className="font-semibold text-amber-200">Known limitations</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>
                The bundled snapshot is a dated import. Some Liquipedia images are unavailable and gracefully fall
                back to initials.
              </li>
              <li>
                Live match data, map vetoes and player statistics require a PandaScore token and may require a
                paid plan for historical detail.
              </li>
              <li>E-mail delivery requires RESEND_API_KEY; no mail is sent without it.</li>
              <li>Web push is not enabled; notifications are in-app only.</li>
              <li>Head-to-head records and advanced analytics are not sourced and therefore not displayed.</li>
            </ul>
          </div>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/rankings" className={buttonClasses("secondary", "md")}>
          <Trophy className="h-4 w-4" /> View rankings
        </Link>
        <Link href="/search" className={buttonClasses("secondary", "md")}>
          <Info className="h-4 w-4" /> Search the database
        </Link>
      </div>
    </div>
  );
}

function Principle({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
      <span>{children}</span>
    </li>
  );
}

function Capability({
  label,
  available,
  note,
}: {
  label: string;
  available: boolean;
  note?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-line/50 bg-surface/20 px-2.5 py-2">
      <span className="text-ink/85">{label}</span>
      <span className={available ? "text-emerald-400" : "text-muted"}>
        {available ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
      </span>
      {note && <span className="text-[9px] uppercase tracking-wider text-muted">{note}</span>}
    </div>
  );
}

function SourceCard({
  icon,
  name,
  license,
  href,
  description,
}: {
  icon: React.ReactNode;
  name: string;
  license: string;
  href: string;
  description: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="card card-hover flex flex-col p-4"
    >
      <div className="flex items-center gap-2">
        <span className="text-accent">{icon}</span>
        <p className="text-sm font-semibold">{name}</p>
        <ExternalLink className="ml-auto h-3.5 w-3.5 text-muted" />
      </div>
      <p className="mt-2 flex-1 text-[11px] leading-relaxed text-muted">{description}</p>
      <p className="mt-3 text-[9px] font-bold uppercase tracking-wider text-ink/40">{license}</p>
    </a>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-accent-muted text-[11px] font-bold text-accent">
        {n}
      </span>
      <span className="leading-relaxed">{children}</span>
    </li>
  );
}

