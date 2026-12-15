import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotificationPreferences, getNotifications, getUnreadNotificationCount } from "@/lib/queries";
import { isAdminEmail } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) {
    return NextResponse.json(
      { user: null, notifications: [], unread: 0, pushEnabled: false, isAdmin: false },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  }

  const [notifications, unread, prefs] = await Promise.all([
    getNotifications(user.id, 8).catch(() => []),
    getUnreadNotificationCount(user.id).catch(() => 0),
    getNotificationPreferences(user.id).catch(() => null),
  ]);

  return NextResponse.json(
    {
      user: {
        displayName: user.displayName,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      notifications,
      unread,
      pushEnabled: Boolean(prefs?.pushEnabled),
      isAdmin: user.role === "admin" || isAdminEmail(user.email),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
