"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function PrimaryNav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={cn("flex items-center gap-0.5", className)} aria-label="Primary">
      {NAV_ITEMS.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative whitespace-nowrap rounded-md px-2 py-2 text-xs font-semibold transition-colors xl:px-2.5 xl:text-[13px]",
              active ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {item.label}
            {active && (
              <span className="absolute inset-x-2.5 -bottom-0.5 h-0.5 rounded-full bg-accent" aria-hidden />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
