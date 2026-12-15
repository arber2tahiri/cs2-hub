import { NextResponse } from "next/server";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/**
 * Basic CSRF hardening for state-changing requests.
 * Browsers send Origin on cross-site POSTs; requests without an Origin are
 * allowed and still protected by SameSite=Lax session cookies. When an Origin
 * is present, it must match a configured app URL or the request host.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const normalizedOrigin = origin.replace(/\/$/, "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const hostOrigins = host
    ? [`https://${host}`, `http://${host}`]
    : [];
  if (host && forwardedProto) hostOrigins.push(`${forwardedProto}://${host}`);

  const allowed = new Set(
    [
      ...(process.env.NEXT_PUBLIC_APP_URL ? [process.env.NEXT_PUBLIC_APP_URL] : []),
      ...(process.env.APP_URL ? [process.env.APP_URL] : []),
      ...hostOrigins,
    ]
      .filter(Boolean)
      .map((value) => value.replace(/\/$/, "")),
  );

  return allowed.has(normalizedOrigin);
}

export function isAdminEmail(email: string): boolean {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export function authorizeCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "");
  return token.length > 0 && token === secret;
}
