"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { IdleSessionGuard } from "@/components/auth/idle-session-guard";
import { ClinicIntro } from "@/components/intro/clinic-intro";

interface AppShellProps {
  children: ReactNode;
}

const STANDALONE_PREFIXES = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/subscribe",
  "/admin",
];

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isPublicQueueTicket = pathname.startsWith("/queue/");
  const isStandalone =
    isPublicQueueTicket ||
    STANDALONE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

  if (isStandalone) {
    return (
      <div className="min-h-screen w-full bg-canvas text-ink">
        {!isPublicQueueTicket && <ClinicIntro />}
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink">
      <ClinicIntro />
      <IdleSessionGuard loginPath="/login" />
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
