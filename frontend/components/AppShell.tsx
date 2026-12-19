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
import { ClickSpark } from "./ClickSpark";
import Galaxy from "./Galaxy";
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
  const isLight = mounted && theme === "light";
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

  return (
    <ClickSpark>
      <div className="lapse-canvas-bg relative min-h-screen text-slate-900 dark:text-slate-100">
        <div className="pointer-events-none fixed inset-0 z-0">
          <Galaxy
            density={1}
            glowIntensity={0.3}
            flareIntensity={1}
            starSpeed={0.5}
            mouseRepulsion
            clickWarp
            lightMode={isLight}
            opacity={isHome ? (isLight ? 0.45 : 0.92) : isLight ? 0.18 : 0.45}
            starColors={
              isLight
                ? ["#1d4ed8", "#6d28d9", "#0284c7"]
                : ["#ffffff", "#bfe3ff", "#8fb8ff"]
            }
          />
        </div>
        <header
          className={`sticky top-0 z-40 border-b transition-all duration-300 ${
            scrolled || mobileOpen
              ? "border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#070b15]/80"
              : "border-transparent bg-transparent"
          }`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link href="/" className="lapse-nav-drop group flex shrink-0 items-center gap-2.5">
              <LapseLogo className="h-9 w-9" />
              <span className="whitespace-nowrap text-sm font-bold tracking-wider text-slate-900 transition-colors duration-200 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-300">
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
                  className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-slate-200/70 backdrop-blur-xs transition-[transform,width,opacity] duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] dark:bg-slate-800/70"
                />
              )}
              {pill && (
                <span
                  aria-hidden="true"
                  style={{
                    width: `${pill.width}px`,
                    transform: `translateX(${pill.left}px)`,
                  }}
                  className="lapse-pill-glow pointer-events-none absolute inset-y-0 left-0 rounded-full bg-blue-50/90 ring-1 ring-blue-200/90 backdrop-blur-xs transition-[transform,width] duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)] dark:bg-blue-600/25 dark:ring-blue-400/45"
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
                        ? `${
                            pill
                              ? ""
                              : "bg-blue-50/90 ring-1 ring-blue-200/90 dark:bg-blue-600/25 dark:ring-blue-500/45"
                          } text-blue-700 dark:text-blue-200`
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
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
              <ThemeToggle />

              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                aria-label="Toggle navigation"
                aria-expanded={mobileOpen}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-xs transition-transform active:scale-95 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <nav
              aria-label="Mobile navigation"
              className="lapse-fade-in border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xl lg:hidden dark:border-slate-800/80 dark:bg-[#0b1120]/95"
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
                          ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-600/20 dark:text-blue-200 dark:ring-blue-500/40"
                          : "text-slate-600 hover:translate-x-1 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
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

        <main key={pathname} className="lapse-page-enter relative z-10 mx-auto max-w-7xl px-4 py-7 sm:px-6">
          {children}
        </main>
      </div>
    </ClickSpark>
  );
}
