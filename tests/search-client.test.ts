import { describe, expect, it } from "vitest";
import { newsCategoryLabel } from "@/lib/constants";
import {
  EMPTY_SEARCH_RESULTS,
  buildSearchHits,
  hasSearchResults,
  searchHref,
  type SearchResults,
} from "@/lib/search-client";

const results: SearchResults = {
  players: [
    {
      nickname: "donk",
      fullName: "Danil Kryshkovets",
      slug: "donk",
      avatarUrl: null,
      teamName: "Team Spirit",
      teamSlug: "team-spirit",
      teamLogo: null,
      countryCode: "RU",
    },
  ],
  teams: [
    {
      name: "Team Vitality",
      slug: "team-vitality",
      logoUrl: null,
      worldRank: 1,
    },
  ],
  tournaments: [],
  matches: [],
  news: [],
};

describe("search client helpers", () => {
  it("reports empty and populated results", () => {
    expect(hasSearchResults(EMPTY_SEARCH_RESULTS)).toBe(false);
    expect(hasSearchResults(results)).toBe(true);
  });

  it("flattens results into stable, navigable hits", () => {
    const hits = buildSearchHits(results);
    expect(hits.map((hit) => hit.id)).toEqual(["player:donk", "team:team-vitality"]);
    expect(hits[0]).toMatchObject({
      kind: "player",
      href: "/players/donk",
      title: "donk",
      subtitle: "Danil Kryshkovets",
      meta: "Team Spirit",
      imageType: "avatar",
    });
    expect(hits[1]).toMatchObject({
      kind: "team",
      href: "/teams/team-vitality",
      title: "Team Vitality",
      meta: "#1",
      imageType: "logo",
    });
  });

  it("caps each entity group", () => {
    const many: SearchResults = {
      ...EMPTY_SEARCH_RESULTS,
      players: Array.from({ length: 8 }, (_, index) => ({
        nickname: `Player ${index}`,
        slug: `player-${index}`,
        avatarUrl: null,
        teamName: null,
      })),
    };
    expect(buildSearchHits(many, 3)).toHaveLength(3);
  });

  it("encodes full-results links", () => {
    expect(searchHref("  donk  ")).toBe("/search?q=donk");
    expect(searchHref("Team Vitality")).toBe("/search?q=Team%20Vitality");
  });
});

describe("news category labels", () => {
  it("maps canonical and legacy categories to requested labels", () => {
    expect(newsCategoryLabel("cs2-updates")).toBe("CS2 Updates");
    expect(newsCategoryLabel("update")).toBe("CS2 Updates");
    expect(newsCategoryLabel("major")).toBe("Tournaments");
    expect(newsCategoryLabel("team")).toBe("Team News");
    expect(newsCategoryLabel("player")).toBe("Player News");
    expect(newsCategoryLabel("skins")).toBe("Skins and Updates");
    expect(newsCategoryLabel("unknown")).toBe("News");
  });
});
