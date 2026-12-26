"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Moon,
  Sun,
  Menu,
  Languages,
  UserCircle2,
  Settings,
  LogIn,
  Info,
} from "lucide-react";
import { useApp } from "@/providers/app-providers";
import { DEMO_NOTIFICATIONS } from "@/data/demo-data";
import { cn } from "@/lib/utils";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const {
    theme,
    locale,
    dict,
    toggleTheme,
    toggleLocale,
    globalSearch,
    setGlobalSearch,
  } = useApp();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = DEMO_NOTIFICATIONS.filter(
    (item) => !item.read && !dismissedIds.includes(item.id)
  ).length;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-raised text-ink-secondary transition-colors hover:text-ink lg:hidden"
          aria-label={dict.nav.openMenu}
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </button>

        <div className="relative w-full max-w-sm">
          <span className="pointer-events-none absolute top-1/2 start-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-black/5 sm:start-2.5 sm:h-7 sm:w-7">
            <img
              src="/suriix-clinic-logo.png"
              alt=""
              className="absolute max-w-none" style={{ width: "341.333%", height: "227.556%", left: "-22.222%", top: "-53.333%" }}
              aria-hidden="true"
            />
          </span>
          <input
            type="search"
            value={globalSearch}
            onChange={(event) => setGlobalSearch(event.target.value)}
            placeholder={dict.topbar.searchPlaceholder}
            className="h-10 w-full rounded-xl border border-line bg-surface-raised/70 ps-12 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent-border focus:bg-surface focus:outline-none sm:h-9 sm:ps-12"
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={toggleLocale}
          className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-raised/70 px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
          aria-label={dict.topbar.switchLanguage}
        >
          <Languages className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span className="hidden sm:inline">{dict.topbar.switchLanguage}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-raised/70 text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
          aria-label={theme === "dark" ? dict.topbar.switchToLight : dict.topbar.switchToDark}
          title={theme === "dark" ? dict.topbar.switchToLight : dict.topbar.switchToDark}
        >
          {theme === "dark" ? (
            <Sun className="h-[17px] w-[17px]" strokeWidth={1.5} />
          ) : (
            <Moon className="h-[17px] w-[17px]" strokeWidth={1.5} />
          )}
        </button>

        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-raised/70 text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
            aria-label={dict.topbar.notifications}
            aria-expanded={notificationsOpen}
          >
            <Bell className="h-[17px] w-[17px]" strokeWidth={1.5} />
            {unreadCount > 0 && (
              <span
                className="absolute top-2 end-2 h-2 w-2 rounded-full bg-accent"
                aria-hidden="true"
              />
            )}
          </button>

          {notificationsOpen && (
            <div
              className="absolute end-0 top-11 z-40 w-[300px] rounded-2xl border border-line bg-surface p-3 shadow-xl shadow-black/20 sm:w-[320px]"
              role="dialog"
              aria-label={dict.topbar.notifications}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-sm font-medium text-ink">
                  {dict.topbar.notifications}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setDismissedIds(DEMO_NOTIFICATIONS.map((n) => n.id))}
                    className="text-xs text-accent-ink hover:underline"
                  >
                    {dict.topbar.markAllRead}
                  </button>
                )}
              </div>

              <div className="flex flex-col divide-y divide-line">
                {DEMO_NOTIFICATIONS.map((item) => {
                  const isUnread = !item.read && !dismissedIds.includes(item.id);
                  return (
                    <div key={item.id} className="flex items-start gap-2.5 py-2.5 px-1">
                      <span
                        className={cn(
                          "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                          isUnread ? "bg-accent" : "bg-ink-muted/40"
                        )}
                        aria-hidden="true"
                      />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-xs leading-relaxed text-ink">
                          {item.title[locale]}
                        </span>
                        <span className="text-[11px] text-ink-muted">{item.time[locale]}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-2 border-t border-line pt-2 text-[11px] text-ink-muted">
                {dict.topbar.noBackendNotice}
              </p>
            </div>
          )}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotificationsOpen(false);
            }}
            className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface-raised/70 px-2 transition-colors hover:border-line-strong sm:px-2.5"
            aria-label={dict.topbar.profile}
            aria-expanded={profileOpen}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
              <UserCircle2 className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <div className="hidden flex-col items-start text-start leading-tight md:flex">
              <span className="max-w-[140px] truncate text-xs font-medium text-ink">
                {dict.topbar.demoAccountName}
              </span>
              <span className="text-[10px] text-ink-muted">{dict.topbar.demoRole}</span>
            </div>
          </button>

          {profileOpen && (
            <div
              className="absolute end-0 top-11 z-40 w-64 rounded-2xl border border-line bg-surface p-2 shadow-xl shadow-black/20"
              role="menu"
            >
              <div className="border-b border-line px-3 py-2.5">
                <p className="text-sm font-medium text-ink">{dict.topbar.demoAccountName}</p>
                <p className="text-xs text-ink-muted">{dict.topbar.demoRole}</p>
              </div>
              <div className="flex flex-col gap-0.5 py-1.5">
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-ink-secondary transition-colors hover:bg-surface-raised hover:text-ink"
                >
                  <Settings className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>{dict.topbar.menuItems.clinicSettings}</span>
                </Link>
                <Link
                  href="/login"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-ink-secondary transition-colors hover:bg-surface-raised hover:text-ink"
                >
                  <LogIn className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>{locale === "ar" ? "تسجيل الدخول" : "Sign in"}</span>
                </Link>
              </div>
              <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-[11px] text-accent-ink">
                <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                <span>{dict.topbar.menuItems.phaseNotice}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
