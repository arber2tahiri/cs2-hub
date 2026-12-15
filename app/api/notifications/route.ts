import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications, getUnreadNotificationCount } from "@/lib/queries";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/notifications";
import { isSameOrigin, jsonError } from "@/lib/http";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const [items, unread] = await Promise.all([
    getNotifications(user.id, 20),
    getUnreadNotificationCount(user.id),
  ]);
  return NextResponse.json({ items, unread }, { headers: { "Cache-Control": "no-store" } });
}

const actionSchema = z.union([
  z.object({ action: z.literal("read-all") }),
  z.object({ action: z.literal("read"), id: z.string().uuid() }),
]);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid request.", 422);
  if (parsed.data.action === "read-all") {
    await markAllNotificationsRead(user.id);
  } else {
    await markNotificationRead(user.id, parsed.data.id);
  }
  return NextResponse.json({ ok: true, unread: await getUnreadNotificationCount(user.id) });
}
