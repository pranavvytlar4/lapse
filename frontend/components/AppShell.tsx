"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FilePlus2,
  GitCompareArrows,
  Home,
  LayoutDashboard,
  ListChecks,
  Menu,
  PackageCheck,
  X,
} from "lucide-react";
import { AuroraBackground } from "./AuroraBackground";
import { ClickSpark } from "./ClickSpark";
import { InteractiveDotGrid } from "./InteractiveDotGrid";
import { LapseLogo } from "./LapseLogo";
import { useTheme } from "./ThemeProvider";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    icon: Home,
    match: (p: string) => p === "/",
  },
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (p: string) => p.startsWith("/dashboard"),
  },
  {
    href: "/exceptions",
    label: "Exceptions",
    icon: ListChecks,
    match: (p: string) =>
      p === "/exceptions" || (p.startsWith("/exceptions/") && p !== "/exceptions/new"),
  },
  {
    href: "/exceptions/new",
    label: "Create Exception",
    icon: FilePlus2,
    match: (p: string) => p === "/exceptions/new",
  },
  {
    href: "/renewal",
    label: "Renewal Center",
    icon: GitCompareArrows,
    match: (p: string) => p.startsWith("/renewal"),
  },
  {
    href: "/dependencies",
    label: "Dependency Checker",
    icon: PackageCheck,
    match: (p: string) => p.startsWith("/dependencies"),
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const { theme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";
  const isHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const [hoverPill, setHoverPill] = useState<{ left: number; width: number } | null>(null);

  const activeIdx = NAV_ITEMS.findIndex((item) => item.match(pathname));

  const measurePill = useCallback(() => {
    const el = activeIdx >= 0 ? tabRefs.current[activeIdx] : null;
    if (!el) {
      setPill(null);
      return;
    }
    setPill({ left: el.offsetLeft, width: el.offsetWidth });
  }, [activeIdx]);

  const handleTabHover = (idx: number) => {
    const el = tabRefs.current[idx];
    if (!el) return;
    setHoverPill({ left: el.offsetLeft, width: el.offsetWidth });
  };

  useEffect(() => {
    measurePill();
    window.addEventListener("resize", measurePill);
    return () => window.removeEventListener("resize", measurePill);
  }, [measurePill]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const shellContent = (
    <div className="relative flex min-h-screen flex-col text-ink">
      <AuroraBackground />
      <InteractiveDotGrid isDark={isDark} />

      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          scrolled || mobileOpen
            ? "border-line bg-bg-elev/80 backdrop-blur-xl"
            : "border-transparent bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="lapse-nav-drop group flex shrink-0 items-center gap-2.5">
            <LapseLogo className="h-9 w-9" monochrome />
            <span className="whitespace-nowrap text-sm font-semibold tracking-wider text-ink transition-colors duration-200 group-hover:text-accent">
              LAPSE
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            onMouseLeave={() => setHoverPill(null)}
            className="relative hidden items-center gap-1 lg:flex"
          >
            {hoverPill && (
              <span
                aria-hidden="true"
                style={{
                  width: `${hoverPill.width}px`,
                  transform: `translateX(${hoverPill.left}px)`,
                }}
                className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-bg-subtle/90 backdrop-blur-xs transition-[transform,width,opacity] duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              />
            )}
            {pill && (
              <span
                aria-hidden="true"
                style={{
                  width: `${pill.width}px`,
                  transform: `translateX(${pill.left}px)`,
                }}
                className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-accent/12 ring-1 ring-accent/35 backdrop-blur-xs transition-[transform,width] duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)] dark:bg-accent/20 dark:ring-accent/45"
              />
            )}
            {NAV_ITEMS.map((item, idx) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  href={item.href}
                  onMouseEnter={() => handleTabHover(idx)}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className={`lapse-nav-drop group/nav relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 hover:-translate-y-px active:scale-95 ${
                    active
                      ? `${pill ? "" : "bg-accent/12 ring-1 ring-accent/35"} text-accent`
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/nav:scale-125 group-hover/nav:-rotate-12 ${
                      active ? "lapse-icon-active" : ""
                    }`}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div
            style={{ animationDelay: "220ms" }}
            className="lapse-nav-drop flex shrink-0 items-center gap-2"
          >
            <ThemeToggle variant="icon" />

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-line bg-bg-elev/80 text-ink-muted backdrop-blur-md transition duration-200 hover:border-accent/40 hover:text-ink active:scale-95 lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lapse-fade-in border-t border-line bg-bg-elev/95 px-4 py-3 backdrop-blur-xl lg:hidden"
          >
            <div className="grid gap-1.5">
              {NAV_ITEMS.map((item, idx) => {
                const active = item.match(pathname);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    style={{ animationDelay: `${idx * 40}ms` }}
                    className={`lapse-drawer-item flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 active:scale-[0.98] ${
                      active
                        ? "bg-accent/12 text-accent ring-1 ring-accent/35"
                        : "text-ink-muted hover:translate-x-1 hover:bg-bg-subtle hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {isHome ? (
        <>
          <main key={pathname} className="relative z-10 flex w-full flex-1 items-center">
            {children}
          </main>
          <footer className="relative z-10 w-full border-t border-line/60 bg-bg-elev/30 backdrop-blur-sm">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-3 gap-y-2 px-5 py-5 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-2 font-semibold text-ink">
                <LapseLogo className="h-4 w-4" monochrome />
                LAPSE
              </span>
              <span aria-hidden="true">·</span>
              <span>© 2026</span>
              <span aria-hidden="true">·</span>
              <span>Decision-Memory System</span>
            </div>
          </footer>
        </>
      ) : (
        <main
          key={pathname}
          className="lapse-page-enter relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6"
        >
          {children}
        </main>
      )}
    </div>
  );

  return isHome ? shellContent : <ClickSpark>{shellContent}</ClickSpark>;
}
