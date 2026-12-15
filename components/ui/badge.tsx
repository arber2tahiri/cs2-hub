import { cn } from "@/lib/utils";

type Tone = "accent" | "live" | "muted" | "success" | "warning" | "danger" | "info";

const tones: Record<Tone, string> = {
  accent: "border-accent/30 bg-accent-muted text-accent",
  live: "border-live/40 bg-live/10 text-live",
  muted: "border-line bg-elevated text-muted",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  danger: "border-red-500/30 bg-red-500/10 text-red-400",
  info: "border-sky-500/30 bg-sky-500/10 text-sky-400",
};

export function Badge({
  children,
  tone = "muted",
  className,
  dot = false,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        tones[tone],
        className,
      )}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            tone === "live" ? "animate-pulse-live bg-live" : "bg-current",
          )}
        />
      )}
      {children}
    </span>
  );
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "live":
      return "live";
    case "upcoming":
      return "accent";
    case "completed":
      return "muted";
    case "canceled":
      return "danger";
    case "postponed":
      return "warning";
    default:
      return "muted";
  }
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const label = status === "live" ? "Live" : status === "completed" ? "Final" : status === "upcoming" ? "Upcoming" : status;
  return (
    <Badge tone={statusTone(status)} dot={status === "live"} className={className}>
      {label}
    </Badge>
  );
}
