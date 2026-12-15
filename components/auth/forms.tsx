"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
} from "@/app/actions/auth";
import type { AuthState } from "@/lib/auth/validation";
import { cn } from "@/lib/utils";

const initialState: AuthState = { status: "idle" };

const inputClass =
  "h-11 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-accent/60";

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-[11px] text-red-400">
      <AlertCircle className="h-3 w-3" /> {messages[0]}
    </p>
  );
}

function Alert({ state }: { state: AuthState }) {
  if (state.status === "idle" || !state.message) return null;
  const success = state.status === "success";
  return (
    <div
      className={cn(
        "mb-4 rounded-lg border px-3 py-2.5 text-xs",
        success ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-300",
      )}
      role={success ? "status" : "alert"}
    >
      <p className="flex items-start gap-1.5">
        {success ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
        <span>
          {state.message}
          {state.devResetUrl && (
            <>
              {" "}
              <Link href={state.devResetUrl} className="font-semibold underline">
                Open reset link
              </Link>
            </>
          )}
        </span>
      </p>
    </div>
  );
}

function Submit({ label, pending }: { label: string; pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-bold text-[#0B0E13] transition-colors hover:bg-accent-hover disabled:opacity-60"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {label}
    </button>
  );
}

export function LoginForm({ next, reset }: { next: string; reset?: boolean }) {
  const [state, action, pending] = useActionState(loginAction, initialState);
  return (
    <form action={action} className="space-y-4">
      {reset && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          Password updated. Sign in with your new password.
        </div>
      )}
      <Alert state={state} />
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="label mb-1.5 block">E-mail</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className={inputClass}
        />
        <FieldError messages={state.fieldErrors?.email} />
      </label>
      <label className="block">
        <span className="label mb-1.5 block">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className={inputClass}
        />
        <FieldError messages={state.fieldErrors?.password} />
      </label>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-[11px] font-semibold text-muted hover:text-accent">
          Forgot password?
        </Link>
      </div>
      <Submit label="Sign in" pending={pending} />
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(registerAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <Alert state={state} />
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="label mb-1.5 block">Display name</span>
        <input name="displayName" required minLength={2} maxLength={40} placeholder="How you appear on CS2 HUB" className={inputClass} />
        <FieldError messages={state.fieldErrors?.displayName} />
      </label>
      <label className="block">
        <span className="label mb-1.5 block">E-mail</span>
        <input name="email" type="email" autoComplete="email" required placeholder="you@example.com" className={inputClass} />
        <FieldError messages={state.fieldErrors?.email} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label mb-1.5 block">Password</span>
          <input name="password" type="password" autoComplete="new-password" required className={inputClass} />
          <FieldError messages={state.fieldErrors?.password} />
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Confirm password</span>
          <input name="confirmPassword" type="password" autoComplete="new-password" required className={inputClass} />
          <FieldError messages={state.fieldErrors?.confirmPassword} />
        </label>
      </div>
      <p className="text-[11px] text-muted">
        At least 10 characters with a letter and a number. Passwords are hashed with bcrypt; sessions use
        httpOnly cookies.
      </p>
      <Submit label="Create account" pending={pending} />
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <Alert state={state} />
      <label className="block">
        <span className="label mb-1.5 block">E-mail</span>
        <input name="email" type="email" autoComplete="email" required placeholder="you@example.com" className={inputClass} />
        <FieldError messages={state.fieldErrors?.email} />
      </label>
      <Submit label="Send reset link" pending={pending} />
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <Alert state={state} />
      <input type="hidden" name="token" value={token} />
      <label className="block">
        <span className="label mb-1.5 block">New password</span>
        <input name="password" type="password" autoComplete="new-password" required className={inputClass} />
        <FieldError messages={state.fieldErrors?.password} />
      </label>
      <label className="block">
        <span className="label mb-1.5 block">Confirm new password</span>
        <input name="confirmPassword" type="password" autoComplete="new-password" required className={inputClass} />
        <FieldError messages={state.fieldErrors?.confirmPassword} />
      </label>
      <Submit label="Update password" pending={pending} />
    </form>
  );
}
