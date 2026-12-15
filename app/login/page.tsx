import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/forms";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata = { title: "Sign in" };

function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser().catch(() => null);
  const params = await searchParams;
  const next = safeNext(params.next);
  if (user) redirect(next);

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to sync favorites, follow matches and receive real notifications."
      footer={
        <>
          New to CS2 HUB?{" "}
          <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-accent hover:text-accent-hover">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm next={next} reset={params.reset === "1"} />
    </AuthShell>
  );
}

