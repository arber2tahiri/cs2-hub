import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/forms";

export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.token) ? params.token[0] : params.token;
  const token = (raw ?? "").trim();

  if (!token) {
    return (
      <AuthShell
        title="Invalid reset link"
        subtitle="This page needs a valid reset token. Request a fresh link from the password recovery page."
        footer={
          <Link href="/login" className="font-semibold text-accent hover:text-accent-hover">
            Back to sign in
          </Link>
        }
      >
        <Link
          href="/forgot-password"
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-accent text-sm font-bold text-[#0B0E13] hover:bg-accent-hover"
        >
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Your reset link is single-use. Updating your password signs out every existing session."
      footer={
        <Link href="/login" className="font-semibold text-accent hover:text-accent-hover">
          Back to sign in
        </Link>
      }
    >
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}

