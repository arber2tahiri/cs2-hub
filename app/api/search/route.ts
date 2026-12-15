import { NextResponse } from "next/server";
import { globalSearch } from "@/lib/queries";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().slice(0, 60);
  if (query.length < 2) {
    return NextResponse.json({ teams: [], players: [], tournaments: [], matches: [], news: [] });
  }
  const limit = await rateLimit(`search:${request.headers.get("x-forwarded-for") ?? "local"}`, 90, 60_000);
  if (!limit.success) {
    return NextResponse.json({ error: "Too many searches. Please slow down." }, { status: 429 });
  }
  try {
    const results = await globalSearch(query, 5);
    return NextResponse.json(results, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("search failed", error);
    return NextResponse.json({ error: "Search is temporarily unavailable." }, { status: 500 });
  }
}
