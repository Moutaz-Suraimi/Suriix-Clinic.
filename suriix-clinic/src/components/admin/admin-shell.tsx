"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Users,
  ClipboardList,
  CreditCard,
  BarChart3,
  History,
  Activity,
  LifeBuoy,
  Settings,
  LogOut,
  Languages,
  Moon,
  Sun,
  Menu,
  X,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { IdleSessionGuard } from "@/components/auth/idle-session-guard";
import { useApp } from "@/providers/app-providers";
import { cn } from "@/lib/utils";

interface AdminNavItem {
  href: string;
  labelAr: string;
  labelEn: string;
  icon: LucideIcon;
}

const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", labelAr: "لوحة المعلومات", labelEn: "Overview", icon: LayoutDashboard },
  { href: "/admin/clinics", labelAr: "إدارة العيادات", labelEn: "Clinics", icon: Building2 },
  { href: "/admin/users", labelAr: "إدارة المستخدمين", labelEn: "Users", icon: Users },
  { href: "/admin/requests", labelAr: "طلبات التسجيل", labelEn: "Requests", icon: ClipboardList },
  { href: "/admin/subscriptions", labelAr: "مراقبة الاشتراكات والاستخدام", labelEn: "Subscriptions & Usage", icon: CreditCard },
  { href: "/admin/support", labelAr: "الدعم الفني", labelEn: "Support", icon: LifeBuoy },
  { href: "/admin/reports", labelAr: "التقارير", labelEn: "Reports", icon: BarChart3 },
  { href: "/admin/audit", labelAr: "سجل العمليات", labelEn: "Audit Logs", icon: History },
  { href: "/admin/system", labelAr: "مراقبة النظام والتكامل", labelEn: "System & Sync", icon: Activity },
  { href: "/admin/settings", labelAr: "إعدادات المنصة", labelEn: "Platform Settings", icon: Settings },
];

export function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, locale, toggleTheme, toggleLocale } = useApp();
  const isAr = locale === "ar";
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    try {
      window.localStorage.removeItem("suriix-last-active-at");
    } catch {
      // Ignore storage errors
    }
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function renderSidebarContent(isMobileDrawer: boolean) {
    return (
      <>
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line px-4">
          <div className="flex min-w-0 flex-col">
            <SuriixLogo />
            <span className="mt-0.5 ps-12 text-[10px] font-medium text-accent-ink">
              {isAr ? "إدارة منصة العيادات" : "Clinic Platform Admin"}
            </span>
          </div>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-raised hover:text-ink"
              aria-label={isAr ? "إغلاق القائمة" : "Close menu"}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "relative flex h-10 shrink-0 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                  isActive
                    ? "bg-accent-soft font-medium text-accent-ink"
                    : "text-ink-secondary hover:bg-surface-raised hover:text-ink"
                )}
              >
                {isActive && (
                  <span
                    className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-accent"
                    aria-hidden="true"
                  />
                )}
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
                <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-line p-3">
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink">{adminName}</p>
              <p className="text-[10px] text-ink-muted">SUPER_ADMIN</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-ink-secondary hover:bg-surface-raised hover:text-[var(--danger-text)]"
          >
            <LogOut className="icon-directional h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{isAr ? "تسجيل الخروج" : "Sign out"}</span>
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-canvas text-ink">
      <IdleSessionGuard loginPath="/admin/login" />

      {/* Desktop Sidebar: always in flex flow so it can never overlap content */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[264px] lg:shrink-0 lg:flex-col border-e border-line bg-sidebar">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer: rendered only when explicitly opened */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-[264px] max-w-[85vw] flex-col border-e border-line bg-sidebar shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-raised text-ink-secondary hover:text-ink lg:hidden"
              aria-label={isAr ? "فتح القائمة" : "Open menu"}
            >
              <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </button>
            <span className="truncate text-xs font-medium text-ink-secondary">
              {isAr
                ? "لوحة إدارة Suriix Clinic — منفصلة عن السجلات الطبية والتسعير التجاري في Suriix.com"
                : "Suriix Clinic Admin — isolated from medical records and Suriix.com pricing"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLocale}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-raised/70 px-2.5 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <Languages className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span className="hidden sm:inline">{isAr ? "EN" : "العربية"}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-raised/70 text-ink-secondary hover:text-ink"
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="h-[17px] w-[17px]" strokeWidth={1.5} />
              ) : (
                <Moon className="h-[17px] w-[17px]" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
