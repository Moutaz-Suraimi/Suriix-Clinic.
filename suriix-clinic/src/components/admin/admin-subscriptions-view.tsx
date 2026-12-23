"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

interface SubRow {
  id: string;
  syncSource: string;
  billingCycle: string;
  status: string;
  startsAt: string;
  endsAt: string;
  clinic: { nameAr: string; slug: string };
  plan: { nameAr: string; nameEn: string; maxDoctors: number; maxStaff: number; maxUsers: number };
  usage: {
    doctorsUsed: number;
    receptionUsed: number;
    staffUsed: number;
    totalUsed: number;
    usagePct: number;
    overLimit: boolean;
  };
}

export function AdminSubscriptionsView() {
  const { locale } = useApp();
  const isAr = locale === "ar";
  const [rows, setRows] = useState<SubRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/subscriptions")
      .then((r) => (r.ok ? r.json() : { subscriptions: [] }))
      .then((d: { subscriptions: SubRow[] }) => {
        if (!active) return;
        setRows(d.subscriptions);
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
        title={isAr ? "مراقبة الاشتراكات واستخدام الباقات" : "Subscriptions & Usage Monitor"}
        subtitle={
          isAr
            ? "صفحة مراقبة تشغيلية فقط — الأسعار والمدفوعات التجارية تُدار مركزياً في Suriix.com"
            : "Read-only operational monitoring — commercial pricing and payments belong to Suriix.com"
        }
      />

      <EmptyNotice
        title={isAr ? "مصدر الحقيقة التجاري: Suriix.com" : "Commercial source of truth: Suriix.com"}
        description={
          isAr
            ? "لا تسمح هذه اللوحة بتعديل الأسعار أو تسجيل المدفوعات. تعرض فقط حالة الاشتراك ونسبة استخدام الحدود الفعلية لكل عيادة."
            : "Pricing and commercial payments cannot be edited here. Only subscription status and seat usage are displayed."
        }
      />

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-raised/60 text-xs font-medium text-ink-secondary">
                <th className="px-4 py-3 text-start">{isAr ? "العيادة" : "Clinic"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الباقة" : "Plan"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "المصدر" : "Sync"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الاستخدام" : "Usage"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "نهاية الفترة" : "Ends at"}</th>
                <th className="px-4 py-3 text-end">{isAr ? "الحالة" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "جاري التحميل..." : "Loading..."}</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "لا توجد اشتراكات نشطة بعد." : "No subscriptions yet."}</td></tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-raised/40">
                    <td className="px-4 py-3 font-medium text-ink">{row.clinic.nameAr}</td>
                    <td className="px-4 py-3 text-xs text-ink">{isAr ? row.plan.nameAr : row.plan.nameEn}</td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">{row.syncSource}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      <span className={row.usage.overLimit ? "text-[var(--danger-text)]" : "text-ink"}>
                        {row.usage.totalUsed}/{row.plan.maxUsers} ({row.usage.usagePct}%)
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">{row.endsAt.slice(0, 10)}</td>
                    <td className="px-4 py-3 text-end">
                      <StatusBadge label={row.status} tone={row.status === "ACTIVE" ? "positive" : row.status === "TRIAL" ? "info" : "danger"} />
                    </td>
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
