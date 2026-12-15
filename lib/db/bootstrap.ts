/**
 * Idempotent schema bootstrap.
 *
 * This mirrors db/migrations/0000_init.sql. It is executed automatically on
 * first boot (AUTO_MIGRATE !== "false") so the app works out of the box with
 * either embedded PGlite or a hosted PostgreSQL (Neon) instance.
 *
 * For controlled production deployments prefer:
 *   npm run db:migrate
 */
export const INIT_SQL = /* sql */ `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  role text NOT NULL DEFAULT 'user',
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (lower(email));

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  user_agent text,
  ip_hash text,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_unique ON sessions (token_hash);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS password_reset_token_unique ON password_reset_tokens (token_hash);
CREATE INDEX IF NOT EXISTS password_reset_user_idx ON password_reset_tokens (user_id);

CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  tag text,
  country text,
  country_code text,
  region text,
  logo_url text,
  website text,
  description text,
  founded_year integer,
  coach text,
  world_rank integer,
  ranking_points real,
  rank_updated_at timestamptz,
  provider text NOT NULL DEFAULT 'liquipedia',
  external_id text,
  source_url text,
  source_name text NOT NULL DEFAULT 'Liquipedia',
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS teams_slug_unique ON teams (slug);
CREATE UNIQUE INDEX IF NOT EXISTS teams_provider_external_unique ON teams (provider, external_id);
CREATE INDEX IF NOT EXISTS teams_name_idx ON teams (name);
CREATE INDEX IF NOT EXISTS teams_world_rank_idx ON teams (world_rank);

CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  nickname text NOT NULL,
  full_name text,
  country text,
  country_code text,
  avatar_url text,
  team_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  role text,
  birth_date date,
  bio text,
  provider text NOT NULL DEFAULT 'liquipedia',
  external_id text,
  source_url text,
  source_name text NOT NULL DEFAULT 'Liquipedia',
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS players_slug_unique ON players (slug);
CREATE UNIQUE INDEX IF NOT EXISTS players_provider_external_unique ON players (provider, external_id);
CREATE INDEX IF NOT EXISTS players_nickname_idx ON players (nickname);
CREATE INDEX IF NOT EXISTS players_team_idx ON players (team_id);

CREATE TABLE IF NOT EXISTS team_rosters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'player',
  joined_at date,
  left_at date,
  is_active boolean NOT NULL DEFAULT true,
  source text NOT NULL DEFAULT 'Liquipedia',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS team_rosters_team_player_unique ON team_rosters (team_id, player_id, role);
CREATE INDEX IF NOT EXISTS team_rosters_team_idx ON team_rosters (team_id);
CREATE INDEX IF NOT EXISTS team_rosters_player_idx ON team_rosters (player_id);

CREATE TABLE IF NOT EXISTS tournaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  organizer text,
  tier text,
  status text NOT NULL DEFAULT 'upcoming',
  start_date date,
  end_date date,
  prize_pool_usd integer,
  currency text DEFAULT 'USD',
  location text,
  country text,
  format text,
  logo_url text,
  banner_url text,
  description text,
  team_count integer,
  provider text NOT NULL DEFAULT 'liquipedia',
  external_id text,
  source_url text,
  source_name text NOT NULL DEFAULT 'Liquipedia',
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS tournaments_slug_unique ON tournaments (slug);
CREATE UNIQUE INDEX IF NOT EXISTS tournaments_provider_external_unique ON tournaments (provider, external_id);
CREATE INDEX IF NOT EXISTS tournaments_status_idx ON tournaments (status);
CREATE INDEX IF NOT EXISTS tournaments_start_idx ON tournaments (start_date);

CREATE TABLE IF NOT EXISTS tournament_teams (
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  placement text,
  prize_usd integer,
  source text NOT NULL DEFAULT 'Liquipedia',
  PRIMARY KEY (tournament_id, team_id)
);

CREATE TABLE IF NOT EXISTS matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  external_id text,
  provider text NOT NULL DEFAULT 'liquipedia',
  status text NOT NULL DEFAULT 'upcoming',
  starts_at timestamptz NOT NULL,
  ended_at timestamptz,
  format text NOT NULL DEFAULT 'bo3',
  team_a_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  team_b_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  score_a integer,
  score_b integer,
  winner_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  tournament_id uuid REFERENCES tournaments(id) ON DELETE SET NULL,
  stage text,
  round text,
  stream_url text,
  source_url text,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS matches_slug_unique ON matches (slug);
CREATE UNIQUE INDEX IF NOT EXISTS matches_provider_external_unique ON matches (provider, external_id);
CREATE INDEX IF NOT EXISTS matches_status_start_idx ON matches (status, starts_at);
CREATE INDEX IF NOT EXISTS matches_start_idx ON matches (starts_at);
CREATE INDEX IF NOT EXISTS matches_team_a_idx ON matches (team_a_id);
CREATE INDEX IF NOT EXISTS matches_team_b_idx ON matches (team_b_id);
CREATE INDEX IF NOT EXISTS matches_tournament_idx ON matches (tournament_id);

CREATE TABLE IF NOT EXISTS match_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  map_number integer NOT NULL,
  name text NOT NULL,
  score_a integer,
  score_b integer,
  winner_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending',
  picked_by_team_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  is_decider boolean NOT NULL DEFAULT false,
  external_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS match_maps_match_number_unique ON match_maps (match_id, map_number);

CREATE TABLE IF NOT EXISTS player_match_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  map_id uuid REFERENCES match_maps(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  kills integer,
  deaths integer,
  assists integer,
  headshots integer,
  hs_percent real,
  adr real,
  rating_2 real,
  kast real,
  rounds integer,
  first_kills integer,
  first_deaths integer,
  provider text NOT NULL DEFAULT 'pandascore',
  source text NOT NULL DEFAULT 'PandaScore',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS player_match_stats_match_idx ON player_match_stats (match_id);
CREATE INDEX IF NOT EXISTS player_match_stats_player_idx ON player_match_stats (player_id);
CREATE INDEX IF NOT EXISTS player_match_stats_team_idx ON player_match_stats (team_id);
CREATE INDEX IF NOT EXISTS player_match_stats_map_idx ON player_match_stats (map_id);

CREATE TABLE IF NOT EXISTS rankings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  rank integer NOT NULL,
  points real,
  previous_rank integer,
  change integer,
  region text,
  source text NOT NULL DEFAULT 'Valve Regional Standings',
  source_url text,
  ranking_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS rankings_source_date_team_unique ON rankings (source, ranking_date, team_id);
CREATE INDEX IF NOT EXISTS rankings_date_rank_idx ON rankings (ranking_date, rank);
CREATE INDEX IF NOT EXISTS rankings_team_idx ON rankings (team_id);

CREATE TABLE IF NOT EXISTS news_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  excerpt text,
  content text,
  url text NOT NULL,
  image_url text,
  source text NOT NULL,
  author text,
  category text NOT NULL DEFAULT 'latest',
  published_at timestamptz NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  related_team_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  related_player_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_featured boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX IF NOT EXISTS news_slug_unique ON news_articles (slug);
CREATE UNIQUE INDEX IF NOT EXISTS news_url_unique ON news_articles (url);
CREATE INDEX IF NOT EXISTS news_published_idx ON news_articles (published_at);
CREATE INDEX IF NOT EXISTS news_category_idx ON news_articles (category);

CREATE TABLE IF NOT EXISTS favorite_teams (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, team_id)
);

CREATE TABLE IF NOT EXISTS favorite_players (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, player_id)
);

CREATE TABLE IF NOT EXISTS favorite_tournaments (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tournament_id uuid NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tournament_id)
);

CREATE TABLE IF NOT EXISTS favorite_matches (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, match_id)
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  match_start boolean NOT NULL DEFAULT true,
  match_results boolean NOT NULL DEFAULT true,
  tournament_updates boolean NOT NULL DEFAULT false,
  favorite_news boolean NOT NULL DEFAULT false,
  email_enabled boolean NOT NULL DEFAULT false,
  push_enabled boolean NOT NULL DEFAULT false,
  lead_minutes integer NOT NULL DEFAULT 30,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  url text,
  dedupe_key text NOT NULL,
  read_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS notifications_user_dedupe_unique ON notifications (user_id, dedupe_key);
CREATE INDEX IF NOT EXISTS notifications_user_read_idx ON notifications (user_id, read_at);

CREATE TABLE IF NOT EXISTS sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  kind text NOT NULL,
  status text NOT NULL,
  items integer NOT NULL DEFAULT 0,
  message text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
`;
