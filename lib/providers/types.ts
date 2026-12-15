export type ProviderCapabilities = {
  liveScores: boolean;
  detailedStats: boolean;
  playerStats: boolean;
  rankings: boolean;
  news: boolean;
  realtime: "websocket" | "polling" | "none";
};

export type ProviderTeam = {
  providerId: string;
  name: string;
  slug: string;
  acronym?: string | null;
  logoUrl?: string | null;
  countryCode?: string | null;
};

export type ProviderTournament = {
  providerId: string;
  name: string;
  slug: string;
  tier?: string | null;
  prizePoolUsd?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  logoUrl?: string | null;
};

export type ProviderMap = {
  providerId: string;
  position: number;
  name: string;
  status: "pending" | "live" | "completed";
  scoreA: number | null;
  scoreB: number | null;
  winnerProviderId: string | null;
  players: ProviderPlayerStat[];
};

export type ProviderPlayerStat = {
  providerPlayerId: string;
  nickname: string;
  fullName?: string | null;
  countryCode?: string | null;
  teamProviderId: string | null;
  kills: number | null;
  deaths: number | null;
  assists: number | null;
  headshots: number | null;
  adr: number | null;
  rating: number | null;
  kast: number | null;
  rounds: number | null;
  firstKills: number | null;
  firstDeaths: number | null;
};

export type ProviderMatch = {
  providerId: string;
  slug: string;
  name: string;
  status: "live" | "upcoming" | "completed" | "canceled" | "postponed" | "pending";
  startsAt: string;
  endedAt?: string | null;
  format: string;
  teamA: ProviderTeam | null;
  teamB: ProviderTeam | null;
  scoreA: number | null;
  scoreB: number | null;
  winnerProviderId: string | null;
  tournament: ProviderTournament | null;
  stage?: string | null;
  streamUrl?: string | null;
  maps?: ProviderMap[];
  updatedAt: string;
};

export interface EsportsProvider {
  readonly id: string;
  readonly name: string;
  readonly capabilities: ProviderCapabilities;
  isConfigured(): boolean;
  fetchLiveMatches(): Promise<ProviderMatch[]>;
  fetchUpcomingMatches(limit?: number): Promise<ProviderMatch[]>;
  fetchRecentMatches(limit?: number): Promise<ProviderMatch[]>;
  fetchMatch(providerId: string): Promise<ProviderMatch | null>;
}

export type ProviderStatus = {
  id: string;
  name: string;
  configured: boolean;
  capabilities: ProviderCapabilities;
  note: string;
};
