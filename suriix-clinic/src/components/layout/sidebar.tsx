"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarClock,
  ListOrdered,
  FilePlus2,
  ReceiptText,
  BarChart3,
  Settings,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  type LucideIcon,
} from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  labelKey:
    | "overview"
    | "patients"
    | "doctors"
    | "staff"
    | "appointments"
    | "queue"
    | "prescriptions"
    | "billing"
    | "reports"
    | "settings";
  icon: LucideIcon;
}

interface NavGroup {
  groupKey: "workspace" | "operations" | "finance";
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupKey: "workspace",
    items: [
      { href: "/", labelKey: "overview", icon: LayoutDashboard },
      { href: "/staff", labelKey: "staff", icon: ShieldCheck },
      { href: "/settings", labelKey: "settings", icon: Settings },
    ],
  },
  {
    groupKey: "operations",
    items: [
      { href: "/patients", labelKey: "patients", icon: Users },
      { href: "/doctors", labelKey: "doctors", icon: Stethoscope },
      { href: "/appointments", labelKey: "appointments", icon: CalendarClock },
      { href: "/queue", labelKey: "queue", icon: ListOrdered },
      { href: "/prescriptions", labelKey: "prescriptions", icon: FilePlus2 },
    ],
  },
  {
    groupKey: "finance",
    items: [
      { href: "/billing", labelKey: "billing", icon: ReceiptText },
      { href: "/reports", labelKey: "reports", icon: BarChart3 },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SidebarPlanContext {
  userRole: string;
  userPermissions: string[];
  clinicNameAr: string;
  clinicNameEn: string | null;
  planCode: string;
  planNameAr: string;
  planNameEn: string;
  features: {
    patients: boolean;
    appointments: boolean;
    prescriptions: boolean;
    queue: boolean;
    billing: boolean;
    reports: boolean;
    auditTrail: boolean;
    multiBranch: boolean;
  };
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const { dict, locale } = useApp();
  const [planContext, setPlanContext] = useState<SidebarPlanContext | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/clinic/context")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.clinic || !data?.plan || !data?.user) return;
        setPlanContext({
          userRole: data.user.role,
          userPermissions: Array.isArray(data.user.permissions)
            ? data.user.permissions
            : [],
          clinicNameAr: data.clinic.nameAr,
          clinicNameEn: data.clinic.nameEn,
          planCode: data.plan.code,
          planNameAr: data.plan.nameAr,
          planNameEn: data.plan.nameEn,
          features: data.plan.features,
        });
      })
      .catch(() => {
        // Fallback silently when unauthenticated or DB unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  function isItemVisible(labelKey: NavItem["labelKey"]): boolean {
    if (!planContext) return true;
    const f = planContext.features;
    const role = planContext.userRole;
    const isOwner = role === "CLINIC_OWNER";
    const isDoctor = role === "DOCTOR";
    const isReception = role === "RECEPTIONIST";

    if (labelKey === "staff" || labelKey === "settings") return isOwner;
    if (labelKey === "prescriptions") return (isOwner || isDoctor) && f.prescriptions;
    if (labelKey === "patients") return f.patients;
    if (labelKey === "appointments") return f.appointments;
    if (labelKey === "queue") return f.queue;
    if (labelKey === "billing") return !isDoctor && f.billing;
    if (labelKey === "reports") return !isReception && f.reports;
    return true;
  }

  const renderSidebarContent = (isMobileDrawer: boolean) => (
    <>
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-line px-4",
          !isMobileDrawer && collapsed ? "justify-center px-2" : "justify-between"
        )}
      >
        <Link href="/" onClick={onCloseMobile} className="min-w-0 focus:outline-none">
          <SuriixLogo collapsed={!isMobileDrawer && collapsed} />
        </Link>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-raised hover:text-ink"
            aria-label={dict.nav.closeMenu}
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => isItemVisible(item.labelKey));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.groupKey} className="flex flex-col gap-1">
              {(isMobileDrawer || !collapsed) && (
                <div className="mb-1.5 px-3 text-xs font-medium text-ink-muted">
                  {dict.nav.groups[group.groupKey]}
                </div>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    title={!isMobileDrawer && collapsed ? dict.nav[item.labelKey] : undefined}
                    className={cn(
                      "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                      !isMobileDrawer && collapsed && "justify-center px-0",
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
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        isActive ? "text-accent-ink" : "text-ink-muted group-hover:text-ink"
                      )}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span className={cn("truncate", !isMobileDrawer && collapsed && "hidden")}>
                      {dict.nav[item.labelKey]}
                    </span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        {(isMobileDrawer || !collapsed) && (
          <div className="mb-3 rounded-xl border border-line bg-surface px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-ink">
                {planContext
                  ? locale === "ar"
                    ? planContext.clinicNameAr
                    : planContext.clinicNameEn || planContext.clinicNameAr
                  : dict.brand.name}
              </span>
              <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            </div>
            <p className="mt-1 truncate text-[11px] leading-relaxed text-ink-muted">
              {planContext
                ? locale === "ar"
                  ? planContext.planNameAr
                  : planContext.planNameEn
                : "—"}
            </p>
          </div>
        )}

        {!isMobileDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              "flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-raised hover:text-ink",
              collapsed && "justify-center px-0"
            )}
            aria-label={collapsed ? dict.nav.expandSidebar : dict.nav.collapseSidebar}
          >
            {collapsed ? (
              <PanelLeftOpen className="icon-directional h-4 w-4 shrink-0" strokeWidth={1.5} />
            ) : (
              <PanelLeftClose className="icon-directional h-4 w-4 shrink-0" strokeWidth={1.5} />
            )}
            {!collapsed && <span className="truncate">{dict.nav.collapseSidebar}</span>}
          </button>
        )}
      </div>
    </>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col border-e border-line bg-sidebar transition-[width] duration-200 ease-out",
          collapsed ? "lg:w-[72px]" : "lg:w-[256px]"
        )}
        aria-label={dict.brand.name}
      >
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            className="relative flex h-full w-[264px] max-w-[85vw] flex-col border-e border-line bg-sidebar shadow-2xl"
            aria-label={dict.brand.name}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
