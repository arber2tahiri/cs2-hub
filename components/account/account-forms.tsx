"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Trash2 } from "lucide-react";
import { BrowserNotificationsToggle } from "@/components/notifications/browser-notifications-toggle";
import {
  changePasswordAction,
  deleteAccountAction,
  updateNotificationPreferencesAction,
  updateProfileAction,
  type AccountState,
} from "@/app/actions/account";
import type { NotificationPreferences } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

const initialState: AccountState = { status: "idle" };
const inputClass =
  "h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-accent/60";

function Feedback({ state }: { state: AccountState }) {
  if (state.status === "idle" || !state.message) return null;
  const success = state.status === "success";
  return (
    <div
      role={success ? "status" : "alert"}
      className={cn(
        "mb-4 flex items-start gap-1.5 rounded-lg border px-3 py-2 text-xs",
        success
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          : "border-red-500/30 bg-red-500/10 text-red-300",
      )}
    >
      {success ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
      <span>{state.message}</span>
    </div>
  );
}

function Submit({ label, pending }: { label: string; pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-bold text-[#0B0E13] transition-colors hover:bg-accent-hover disabled:opacity-60"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {label}
    </button>
  );
}

export function ProfileForm({
  displayName,
  avatarUrl,
}: {
  displayName: string;
  avatarUrl: string | null;
}) {
  const [state, action, pending] = useActionState(updateProfileAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <label className="block">
        <span className="label mb-1.5 block">Display name</span>
        <input name="displayName" defaultValue={displayName} required minLength={2} maxLength={40} className={inputClass} />
        {state.fieldErrors?.displayName && <p className="mt-1 text-[11px] text-red-400">{state.fieldErrors.displayName[0]}</p>}
      </label>
      <label className="block">
        <span className="label mb-1.5 block">Avatar URL (https only)</span>
        <input
          name="avatarUrl"
          type="url"
          defaultValue={avatarUrl ?? ""}
          placeholder="https://…"
          className={inputClass}
        />
        {state.fieldErrors?.avatarUrl && <p className="mt-1 text-[11px] text-red-400">{state.fieldErrors.avatarUrl[0]}</p>}
      </label>
      <Submit label="Save profile" pending={pending} />
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <label className="block">
        <span className="label mb-1.5 block">Current password</span>
        <input name="currentPassword" type="password" autoComplete="current-password" required className={inputClass} />
        {state.fieldErrors?.currentPassword && <p className="mt-1 text-[11px] text-red-400">{state.fieldErrors.currentPassword[0]}</p>}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label mb-1.5 block">New password</span>
          <input name="password" type="password" autoComplete="new-password" required className={inputClass} />
          {state.fieldErrors?.password && <p className="mt-1 text-[11px] text-red-400">{state.fieldErrors.password[0]}</p>}
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Confirm new password</span>
          <input name="confirmPassword" type="password" autoComplete="new-password" required className={inputClass} />
          {state.fieldErrors?.confirmPassword && (
            <p className="mt-1 text-[11px] text-red-400">{state.fieldErrors.confirmPassword[0]}</p>
          )}
        </label>
      </div>
      <Submit label="Change password" pending={pending} />
    </form>
  );
}

function Toggle({
  name,
  label,
  description,
  defaultChecked,
}: {
  name: string;
  label: string;
  description: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-line/60 bg-surface/30 p-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="mt-0.5 block text-[11px] text-muted">{description}</span>
      </span>
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF6B35]"
      />
    </label>
  );
}

export function NotificationPreferencesForm({ prefs }: { prefs: NotificationPreferences }) {
  const [state, action, pending] = useActionState(updateNotificationPreferencesAction, initialState);
  return (
    <form action={action} className="space-y-3">
      <Feedback state={state} />
      <Toggle name="matchStart" label="Match start" description="Alert when a followed team or match goes live." defaultChecked={prefs.matchStart} />
      <Toggle name="matchResults" label="Match results" description="Alert with the final score after a followed match ends." defaultChecked={prefs.matchResults} />
      <Toggle name="tournamentUpdates" label="Tournament updates" description="Reserved for event-level updates when a provider supplies them." defaultChecked={prefs.tournamentUpdates} />
      <Toggle name="favoriteNews" label="Favorite news" description="Headlines mentioning followed teams (requires an enrichment provider)." defaultChecked={prefs.favoriteNews} />
      <Toggle name="emailEnabled" label="E-mail delivery" description="Send alerts by e-mail (requires RESEND_API_KEY on the server)." defaultChecked={prefs.emailEnabled} />
      <Toggle name="pushEnabled" label="PWA / browser notifications" description="Show browser alerts for new notifications when permission is granted on this device." defaultChecked={prefs.pushEnabled} />
      <BrowserNotificationsToggle />
      <label className="block">
        <span className="label mb-1.5 block">Reminder lead time (minutes)</span>
        <input
          name="leadMinutes"
          type="number"
          min={5}
          max={1440}
          defaultValue={prefs.leadMinutes}
          className={cn(inputClass, "max-w-[10rem]")}
        />
      </label>
      <Submit label="Save preferences" pending={pending} />
    </form>
  );
}

export function DeleteAccountForm() {
  return (
    <form
      action={deleteAccountAction}
      onSubmit={(event) => {
        if (!confirm("Delete your account and all favorites/notifications? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20"
      >
        <Trash2 className="h-3.5 w-3.5" /> Delete account
      </button>
    </form>
  );
}
