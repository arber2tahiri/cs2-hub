import { Logo } from "@/components/brand/logo";
import { PrimaryNav } from "./primary-nav";
import { MobileBottomNav } from "./mobile-nav";
import { HeaderAuth } from "./header-auth";

export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-50">
        <div
          className="pointer-events-none absolute inset-0 -z-10 border-b border-line/70 bg-bg/85 backdrop-blur-xl"
          aria-hidden
        />
        <div className="container-page flex h-16 items-center gap-2 xl:gap-3">
          <Logo className="shrink-0" />
          <PrimaryNav className="ml-1 hidden lg:flex xl:ml-2" />
          <HeaderAuth />
        </div>
      </header>
      <MobileBottomNav />
    </>
  );
}

