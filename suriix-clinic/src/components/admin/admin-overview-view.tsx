"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Ban,
  Users,
  Stethoscope,
  ClipboardList,
  CreditCard,
  Activity,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { useApp } from "@/providers/app-providers";

interface OverviewData {
  clinics: {
    total: number;
    active: number;
    suspended: number;
    trial: number;
    pending: number;
    newLast30d: number;
  };
  users: {
    total: number;
    owners: number;
    doctors: number;
    receptionists: number;
    staff: number;
  };
  subscriptions: {
    active: number;
    trial: number;
    expired: number;
    suspended: number;
  };
  requests: {
    new: number;
    inReview: number;
  };
  planDistribution: Array<{
    code: string;
    nameAr: string;
    nameEn: string;
    count: number;
  }>;
  integration: {
    webhookSecretConfigured: boolean;
    pendingEventsCount: number;
    lastSuccessEvent: { eventType: string; processedAt: string | null } | null;
    lastFailedEvent: { eventType: string; receivedAt: string; errorMessage: string | null } | null;
  };
}

export function AdminOverviewView() {
  const { locale } = useApp();
  const isAr = locale === "ar";
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) throw new Error("FAILED");
        setData((await res.json()) as OverviewData);
      })
      .catch(() => {
        if (active) setError(isAr ? "تعذّر تحميل بيانات المنصة." : "Failed to load platform metrics.");
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  const maxPlanCount = Math.max(...(data?.planDistribution.map((p) => p.count) ?? [0]), 1);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "لوحة معلومات Suriix Clinic" : "Suriix Clinic Overview"}
        subtitle={
          isAr
            ? "بيانات فعلية مباشرة من قاعدة Supabase — لا توجد أرقام تجريبية أو وهمية"
            : "Live operational metrics directly from Supabase — zero mock data"
        }
        actions={
          <Link
            href="/admin/clinics"
            className="inline-flex h-9 items-center rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
          >
            {isAr ? "إدارة وإنشاء العيادات" : "Manage & create clinics"}
          </Link>
        }
      />

      {error && (
        <div className="rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-4 py-3 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      {!data && !error && (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
          {isAr ? "جاري تحميل الإحصائيات الفعلية..." : "Loading live metrics..."}
        </div>
      )}

      {data && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={Building2} label={isAr ? "إجمالي العيادات" : "Total clinics"} value={data.clinics.total} />
            <MetricCard icon={CheckCircle2} label={isAr ? "العيادات النشطة" : "Active clinics"} value={data.clinics.active} />
            <MetricCard icon={Ban} label={isAr ? "العيادات المعلقة" : "Suspended clinics"} value={data.clinics.suspended} />
            <MetricCard icon={Building2} label={isAr ? "عيادات جديدة (30 يوماً)" : "New clinics (30d)"} value={data.clinics.newLast30d} />
            <MetricCard icon={Users} label={isAr ? "إجمالي المستخدمين" : "Total users"} value={data.users.total} />
            <MetricCard icon={Stethoscope} label={isAr ? "الأطباء" : "Doctors"} value={data.users.doctors} />
            <MetricCard icon={CreditCard} label={isAr ? "الاشتراكات النشطة" : "Active subscriptions"} value={data.subscriptions.active} />
            <MetricCard icon={ClipboardList} label={isAr ? "طلبات التسجيل الجديدة" : "New requests"} value={data.requests.new} />
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <h2 className="text-base font-medium text-ink">
                {isAr ? "توزيع العيادات حسب الباقة" : "Clinics by plan"}
              </h2>
              <div className="flex flex-col gap-3.5">
                {data.planDistribution.map((plan) => (
                  <div key={plan.code} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">
                        {isAr ? plan.nameAr : plan.nameEn}
                      </span>
                      <span className="font-mono text-ink-secondary tabular-nums">{plan.count}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.round((plan.count / maxPlanCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {data.clinics.total === 0 && (
                <p className="text-xs text-ink-muted">
                  {isAr
                    ? "لا توجد عيادات مسجلة بعد. استخدم صفحة إدارة العيادات لإنشاء أول عيادة."
                    : "No clinics registered yet. Use Clinics management to create the first clinic."}
                </p>
              )}
            </section>

            <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-medium text-ink">
                  {isAr ? "حالات الاشتراكات وتكامل Suriix.com" : "Subscriptions & Suriix.com Sync"}
                </h2>
                <Activity className="h-4 w-4 text-accent-ink" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-line bg-surface-raised/50 p-3">
                  <span className="text-ink-muted">{isAr ? "نشط" : "Active"}</span>
                  <p className="mt-1 font-mono text-lg text-ink tabular-nums">{data.subscriptions.active}</p>
                </div>
                <div className="rounded-xl border border-line bg-surface-raised/50 p-3">
                  <span className="text-ink-muted">{isAr ? "تجريبي" : "Trial"}</span>
                  <p className="mt-1 font-mono text-lg text-ink tabular-nums">{data.subscriptions.trial}</p>
                </div>
                <div className="rounded-xl border border-line bg-surface-raised/50 p-3">
                  <span className="text-ink-muted">{isAr ? "منتهي" : "Expired"}</span>
                  <p className="mt-1 font-mono text-lg text-ink tabular-nums">{data.subscriptions.expired}</p>
                </div>
                <div className="rounded-xl border border-line bg-surface-raised/50 p-3">
                  <span className="text-ink-muted">{isAr ? "معلق" : "Suspended"}</span>
                  <p className="mt-1 font-mono text-lg text-ink tabular-nums">{data.subscriptions.suspended}</p>
                </div>
              </div>

              <div className="border-t border-line pt-3 text-xs text-ink-secondary">
                <p>
                  {isAr ? "مفتاح تكامل Webhook:" : "Webhook secret configured:"}{" "}
                  <strong className={data.integration.webhookSecretConfigured ? "text-[var(--positive-text)]" : "text-[var(--warning-text)]"}>
                    {data.integration.webhookSecretConfigured
                      ? isAr
                        ? "مضبوط"
                        : "Configured"
                      : isAr
                        ? "غير مضبوط بعد"
                        : "Not configured"}
                  </strong>
                </p>
                <p className="mt-1 text-ink-muted">
                  {isAr ? "أحداث قيد الانتظار:" : "Pending events:"} {data.integration.pendingEventsCount}
                </p>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  value: number;
}) {
  return (
    <article className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5">
      <div className="min-w-0">
        <span className="block truncate text-xs text-ink-secondary">{label}</span>
        <p className="mt-1.5 font-mono text-2xl font-medium text-ink tabular-nums">{value}</p>
      </div>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-raised text-accent-ink">
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
      </span>
    </article>
  );
}
