import Link from "next/link";
import { Star, UserRound, Users, Trophy, Swords, LogIn } from "lucide-react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { MatchRow } from "@/components/matches/match-card";
import { PlayerCard } from "@/components/players/player-card";
import { TeamCard } from "@/components/teams/team-card";
import { TournamentCard } from "@/components/tournaments/tournament-card";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavorites } from "@/lib/queries";

export const metadata = { title: "Favorites" };

export default async function FavoritesPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <div className="container-page py-10">
        <PageHeader
          eyebrow="Your account"
          title="Favorites"
          description="Follow teams, players, tournaments and matches. Favorites power your notification feed and a personalised home view."
        />
        <EmptyState
          icon={<LogIn className="h-5 w-5" />}
          title="Sign in to use favorites"
          description="Create a free account to save teams and players, follow matches, and receive real match notifications."
          action={
            <div className="flex gap-2">
              <Link href="/login?next=/favorites" className={buttonClasses("primary", "md")}>
                Sign in
              </Link>
              <Link href="/register?next=/favorites" className={buttonClasses("secondary", "md")}>
                Create account
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const favorites = await getFavorites(user.id).catch(() => ({
    teams: [],
    players: [],
    tournaments: [],
    matches: [],
  }));

  const total =
    favorites.teams.length + favorites.players.length + favorites.tournaments.length + favorites.matches.length;

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Your account"
        title="Favorites"
        description={`${total} saved item${total === 1 ? "" : "s"}. Manage who you follow; match alerts are generated from real provider status changes only.`}
        actions={
          <Link href="/notifications" className={buttonClasses("secondary", "md")}>
            Notifications
          </Link>
        }
      />

      {total === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title="Nothing saved yet"
          description="Open any team, player, tournament or match and press Favorite. Saved teams appear in your notification feed when their fixtures go live or finish."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/teams" className={buttonClasses("primary", "sm")}>
                Browse teams
              </Link>
              <Link href="/matches" className={buttonClasses("secondary", "sm")}>
                Browse matches
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-10">
          {favorites.teams.length > 0 && (
            <section>
              <SectionHeader title="Teams" subtitle={`${favorites.teams.length} followed`} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {favorites.teams.map((team) => (
                  <div key={team.id} className="relative">
                    <TeamCard team={team} />
                    <div className="absolute right-2 top-2">
                      <FavoriteButton
                        type="team"
                        id={team.id}
                        initialFavorited
                        authenticated
                        label="team"
                        className="h-7 border-accent/40 bg-bg/80 px-2 text-[10px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {favorites.players.length > 0 && (
            <section>
              <SectionHeader title="Players" subtitle={`${favorites.players.length} followed`} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {favorites.players.map((player) => (
                  <div key={player.id} className="relative">
                    <PlayerCard player={player} />
                    <div className="absolute right-2 top-2">
                      <FavoriteButton
                        type="player"
                        id={player.id}
                        initialFavorited
                        authenticated
                        label="player"
                        className="h-7 border-accent/40 bg-bg/80 px-2 text-[10px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {favorites.tournaments.length > 0 && (
            <section>
              <SectionHeader title="Tournaments" subtitle={`${favorites.tournaments.length} followed`} />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {favorites.tournaments.map((tournament) => (
                  <div key={tournament.id} className="relative">
                    <TournamentCard tournament={tournament as never} />
                    <div className="absolute right-2 top-2">
                      <FavoriteButton
                        type="tournament"
                        id={tournament.id}
                        initialFavorited
                        authenticated
                        label="tournament"
                        className="h-7 border-accent/40 bg-bg/80 px-2 text-[10px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {favorites.matches.length > 0 && (
            <section>
              <SectionHeader title="Matches" subtitle={`${favorites.matches.length} followed`} />
              <div className="card overflow-hidden">
                {favorites.matches.map((match) => (
                  <MatchRow key={match.id} match={match} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Users, label: "Teams", href: "/teams" },
          { icon: UserRound, label: "Players", href: "/players" },
          { icon: Trophy, label: "Tournaments", href: "/tournaments" },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="card card-hover flex items-center gap-3 p-4">
            <item.icon className="h-5 w-5 text-accent" />
            <span className="text-sm font-semibold">Find more {item.label.toLowerCase()}</span>
            <Swords className="ml-auto h-4 w-4 text-muted" />
          </Link>
        ))}
      </div>
    </div>
  );
}

