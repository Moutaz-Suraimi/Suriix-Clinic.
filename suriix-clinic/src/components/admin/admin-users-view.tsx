"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

interface UserRow {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  clinic: { nameAr: string; slug: string } | null;
}

export function AdminUsersView() {
  const { locale } = useApp();
  const isAr = locale === "ar";
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/users")
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d: { users: UserRow[] }) => {
        if (!active) return;
        setUsers(d.users);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة المستخدمين" : "Platform Users"}
        subtitle={
          isAr
            ? "مالكو العيادات والأطباء وموظفو الاستقبال والموظفون المرتبطون بكل عيادة"
            : "Clinic owners, doctors, receptionists, and staff across the platform"
        }
      />

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-raised/60 text-xs font-medium text-ink-secondary">
                <th className="px-4 py-3 text-start">{isAr ? "المستخدم" : "User"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "العيادة" : "Clinic"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الدور" : "Role"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "آخر دخول" : "Last login"}</th>
                <th className="px-4 py-3 text-end">{isAr ? "الحالة" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "جاري التحميل..." : "Loading..."}</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "لا يوجد مستخدمو عيادات بعد." : "No clinic users yet."}</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-raised/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{u.fullName}</p>
                      <p className="font-mono text-[11px] text-ink-muted"><bdi dir="ltr">{u.username}</bdi></p>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">{u.clinic?.nameAr ?? "—"}</td>
                    <td className="px-4 py-3"><StatusBadge label={u.role} tone="info" /></td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">{u.lastLoginAt ? u.lastLoginAt.slice(0, 16).replace("T", " ") : "—"}</td>
                    <td className="px-4 py-3 text-end"><StatusBadge label={u.isActive ? (isAr ? "نشط" : "Active") : (isAr ? "معطل" : "Disabled")} tone={u.isActive ? "positive" : "danger"} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
