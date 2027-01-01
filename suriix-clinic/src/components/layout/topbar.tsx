"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Moon,
  Sun,
  Menu,
  Languages,
  UserCircle2,
  Settings,
  LogOut,
  Info,
} from "lucide-react";
import { useApp } from "@/providers/app-providers";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

interface ActiveUserSummary {
  fullName: string;
  role: string;
  clinicNameAr: string;
  clinicNameEn: string | null;
}

const ROLE_LABELS: Record<string, { ar: string; en: string }> = {
  CLINIC_OWNER: { ar: "مالك العيادة", en: "Clinic Owner" },
  DOCTOR: { ar: "طبيب", en: "Doctor" },
  RECEPTIONIST: { ar: "موظف استقبال", en: "Receptionist" },
  STAFF: { ar: "موظف", en: "Staff" },
  SUPER_ADMIN: { ar: "مدير المنصة", en: "Super Admin" },
};

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const router = useRouter();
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
  const [userSummary, setUserSummary] = useState<ActiveUserSummary | null>(null);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/clinic/context")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.user || !data?.clinic) return;
        setUserSummary({
          fullName: data.user.fullName,
          role: data.user.role,
          clinicNameAr: data.clinic.nameAr,
          clinicNameEn: data.clinic.nameEn,
        });
      })
      .catch(() => {
        // Ignore when unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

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

  async function handleLogout() {
    setProfileOpen(false);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const displayName = userSummary?.fullName ?? (locale === "ar" ? "حساب العيادة" : "Clinic Account");
  const displayRole = userSummary
    ? (ROLE_LABELS[userSummary.role]?.[locale] ?? userSummary.role)
    : "—";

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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/suriix-clinic-app-icon.svg"
              alt=""
              className="h-full w-full object-contain"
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
          </button>

          {notificationsOpen && (
            <div
              className="absolute end-0 top-11 z-40 w-[300px] rounded-2xl border border-line bg-surface p-4 shadow-xl shadow-black/20 sm:w-[320px]"
              role="dialog"
              aria-label={dict.topbar.notifications}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-ink">
                  {dict.topbar.notifications}
                </span>
              </div>
              <p className="py-4 text-center text-xs text-ink-muted">
                {locale === "ar"
                  ? "لا توجد إشعارات جديدة حالياً."
                  : "No new notifications right now."}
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
                {displayName}
              </span>
              <span className="text-[10px] text-ink-muted">{displayRole}</span>
            </div>
          </button>

          {profileOpen && (
            <div
              className="absolute end-0 top-11 z-40 w-64 rounded-2xl border border-line bg-surface p-2 shadow-xl shadow-black/20"
              role="menu"
            >
              <div className="border-b border-line px-3 py-2.5">
                <p className="truncate text-sm font-medium text-ink">{displayName}</p>
                <p className="text-xs text-ink-muted">{displayRole}</p>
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
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs text-[var(--danger-text)] transition-colors hover:bg-[var(--danger-bg)]"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                  <span>{locale === "ar" ? "تسجيل الخروج" : "Sign out"}</span>
                </button>
              </div>
              {userSummary && (
                <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-[11px] text-ink-muted">
                  <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">
                    {locale === "ar"
                      ? userSummary.clinicNameAr
                      : userSummary.clinicNameEn || userSummary.clinicNameAr}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
