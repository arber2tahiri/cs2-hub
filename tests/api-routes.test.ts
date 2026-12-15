import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockGetDb = vi.fn();
const mockGetCurrentUser = vi.fn();
const mockGlobalSearch = vi.fn();
const mockGetNotifications = vi.fn();
const mockGetUnreadNotificationCount = vi.fn();
const mockMarkAllNotificationsRead = vi.fn();
const mockMarkNotificationRead = vi.fn();
const mockIsConfigured = vi.fn(() => false);

vi.mock("@/lib/db", () => ({
  getDb: () => mockGetDb(),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/lib/queries", () => ({
  globalSearch: (...args: unknown[]) => mockGlobalSearch(...args),
  getNotifications: (...args: unknown[]) => mockGetNotifications(...args),
  getUnreadNotificationCount: (...args: unknown[]) => mockGetUnreadNotificationCount(...args),
}));

vi.mock("@/lib/notifications", () => ({
  markAllNotificationsRead: (...args: unknown[]) => mockMarkAllNotificationsRead(...args),
  markNotificationRead: (...args: unknown[]) => mockMarkNotificationRead(...args),
}));

vi.mock("@/lib/providers/pandascore", () => ({
  pandascore: {
    isConfigured: () => mockIsConfigured(),
  },
}));

describe("API routes", () => {
  const prevAppUrl = process.env.APP_URL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.APP_URL = "http://localhost:3000";
  });

  afterEach(() => {
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
  });

  it("GET /api/health returns ok when database responds", async () => {
    mockGetDb.mockResolvedValue({
      execute: vi.fn().mockResolvedValue({ rows: [{ ok: 1 }] }),
    });
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.database).toBe("connected");
    expect(body.provider.pandascore).toBe("not-configured");
  });

  it("GET /api/search returns empty categories for short queries and results for valid queries", async () => {
    const { GET } = await import("@/app/api/search/route");
    const shortRes = await GET(new Request("http://localhost:3000/api/search?q=a"));
    expect(shortRes.status).toBe(200);
    expect(await shortRes.json()).toEqual({
      teams: [],
      players: [],
      tournaments: [],
      matches: [],
      news: [],
    });

    mockGlobalSearch.mockResolvedValue({
      teams: [{ name: "Team Vitality", slug: "team-vitality" }],
      players: [],
      tournaments: [],
      matches: [],
      news: [],
    });
    const res = await GET(new Request("http://localhost:3000/api/search?q=vitality"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.teams).toHaveLength(1);
    expect(mockGlobalSearch).toHaveBeenCalledWith("vitality", 5);
  });

  it("POST /api/favorites/toggle enforces same-origin, auth and schema validation", async () => {
    const { POST } = await import("@/app/api/favorites/toggle/route");

    const badOrigin = await POST(
      new Request("http://localhost:3000/api/favorites/toggle", {
        method: "POST",
        headers: { origin: "https://evil.example" },
        body: JSON.stringify({ type: "team", id: "00000000-0000-0000-0000-000000000001" }),
      }),
    );
    expect(badOrigin.status).toBe(403);

    mockGetCurrentUser.mockResolvedValue(null);
    const unauth = await POST(
      new Request("http://localhost:3000/api/favorites/toggle", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ type: "team", id: "00000000-0000-0000-0000-000000000001" }),
      }),
    );
    expect(unauth.status).toBe(401);

    mockGetCurrentUser.mockResolvedValue({ id: "u-1" });
    const invalid = await POST(
      new Request("http://localhost:3000/api/favorites/toggle", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ type: "invalid", id: "not-a-uuid" }),
      }),
    );
    expect(invalid.status).toBe(422);
  });

  it("GET and POST /api/notifications require auth and mark alerts read", async () => {
    const { GET, POST } = await import("@/app/api/notifications/route");
    mockGetCurrentUser.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);

    mockGetCurrentUser.mockResolvedValue({ id: "u-1" });
    mockGetNotifications.mockResolvedValue([{ id: "n-1", title: "Live" }]);
    mockGetUnreadNotificationCount.mockResolvedValue(1);

    const getRes = await GET();
    expect(getRes.status).toBe(200);
    expect(await getRes.json()).toEqual({
      items: [{ id: "n-1", title: "Live" }],
      unread: 1,
    });

    mockGetUnreadNotificationCount.mockResolvedValue(0);
    const postRes = await POST(
      new Request("http://localhost:3000/api/notifications", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ action: "read-all" }),
      }),
    );
    expect(postRes.status).toBe(200);
    expect(mockMarkAllNotificationsRead).toHaveBeenCalledWith("u-1");
  });
});
