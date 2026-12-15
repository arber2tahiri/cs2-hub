import Link from "next/link";
import { Crosshair } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="container-page flex min-h-[80vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-[#0B0E13]">
              <Crosshair className="h-5 w-5" />
            </span>
            CS2<span className="-ml-1 text-accent">HUB</span>
          </Link>
        </div>
        <div className="card p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide">{title}</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-xs text-muted">{footer}</div>}
      </div>
    </div>
  );
}
