"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderKanban,
  Menu,
  Plus,
  Settings,
  Sparkles,
  X,
} from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "My Workspace", icon: FolderKanban },
  { href: "/create", label: "Create form", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#191919" />
      <rect x="8" y="9" width="16" height="3.2" rx="1.6" fill="#FFFFFF" />
      <rect x="14.4" y="9" width="3.2" height="14" rx="1.6" fill="#6D4AFF" />
    </svg>
  );
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-1.5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <BrandMark />
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-base font-bold tracking-tight text-ink">
                Typeform
              </span>
              <span className="text-[11px] font-semibold text-brand">Studio</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Card */}
        <div className="mt-6 rounded-xl border border-border bg-canvas/70 px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-xs font-bold text-white">
              P
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">Product Workspace</p>
              <p className="truncate text-[11px] text-ink-muted">Default creator</p>
            </div>
          </div>
        </div>

        {/* Quick Create CTA */}
        <div className="mt-4">
          <Link
            href="/create"
            onClick={() => setMobileOpen(false)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#2E2E30] active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            Create a new form
          </Link>
        </div>

        {/* Nav Links */}
        <nav className="mt-6 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href === "/dashboard" && pathname.startsWith("/results"));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-brand-soft/80 text-brand"
                    : "text-ink-muted hover:bg-canvas hover:text-ink"
                }`}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-brand"
                    aria-hidden="true"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Subtle Workspace Footer */}
      <div className="rounded-xl border border-border bg-canvas/50 p-3.5">
        <p className="text-[11px] font-semibold text-ink">Conversational Forms</p>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
          One question at a time with instant themes, live preview, and response analytics.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-2 text-ink-muted hover:bg-canvas hover:text-ink"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2">
          <BrandMark />
          <span className="font-display text-sm font-bold text-ink">Typeform Studio</span>
        </Link>
        <Link
          href="/create"
          className="inline-flex items-center gap-1 rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          New
        </Link>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-ink/25 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-64 border-r border-border bg-white shadow-elevated">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Area */}
      <main className="min-h-screen lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:px-10">{children}</div>
      </main>
    </div>
  );
}
