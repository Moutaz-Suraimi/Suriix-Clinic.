"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  ListOrdered,
  Stethoscope,
  FilePlus2,
  ArrowUpRight,
  Clock3,
  MapPin,
  Phone,
  Settings,
  AlertCircle,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { WeeklyActivityChart, type WeeklyActivityPoint } from "./weekly-activity-chart";
import { useApp } from "@/providers/app-providers";
import { formatNumber } from "@/lib/utils";

interface DashboardQueueRow {
  id: string;
  ticketCode: string;
  status: string;
  time: string;
  patientCode: string;
  patientName: string;
  doctorName: string;
}

interface ClinicDashboardPayload {
  clinic: {
    id: string;
    nameAr: string;
    nameEn: string | null;
    specialtyAr: string;
    specialtyEn: string | null;
    addressAr: string | null;
    addressEn: string | null;
    phone: string | null;
    email: string | null;
    workingDaysAr: string | null;
    workingDaysEn: string | null;
    workingHours: string | null;
  } | null;
  plan: {
    code: string;
    nameAr: string;
    nameEn: string;
  } | null;
  stats: {
    patients: number;
    doctors: number;
    staff: number;
    todayQueueTotal: number;
    activeQueue: number;
    prescriptions: number;
  };
  weeklyActivity: WeeklyActivityPoint[];
  todayQueue: DashboardQueueRow[];
}

const QUEUE_TONE: Record<string, BadgeTone> = {
  WAITING: "neutral",
  ALMOST_READY: "warning",
  CALLED: "info",
  IN_CONSULTATION: "info",
  COMPLETED: "positive",
  CANCELLED: "danger",
};

const QUEUE_LABEL: Record<string, { ar: string; en: string }> = {
  WAITING: { ar: "في الانتظار", en: "Waiting" },
  ALMOST_READY: { ar: "قريب من دوره", en: "Almost Ready" },
  CALLED: { ar: "تم الاستدعاء", en: "Called" },
  IN_CONSULTATION: { ar: "داخل العيادة", en: "In Consultation" },
  COMPLETED: { ar: "مكتمل", en: "Completed" },
  CANCELLED: { ar: "ملغي", en: "Cancelled" },
};

export function DashboardView() {
  const { locale, dict } = useApp();
  const isAr = locale === "ar";
  const [data, setData] = useState<ClinicDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/clinic/dashboard")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(isAr ? "تعذّر تحميل بيانات لوحة التحكم من قاعدة البيانات." : "Unable to load dashboard data.");
        }
        return (await res.json()) as ClinicDashboardPayload;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  const columns: Array<DataTableColumn<DashboardQueueRow>> = [
    {
      key: "ticketCode",
      header: isAr ? "التذكرة" : "Ticket",
      render: (row) => (
        <span className="font-mono text-xs font-medium text-accent-ink">
          <bdi dir="ltr">{row.ticketCode}</bdi>
        </span>
      ),
    },
    {
      key: "patient",
      header: isAr ? "المريض" : "Patient",
      render: (row) => (
        <div className="flex flex-col leading-tight">
          <span className="text-xs font-medium text-ink">{row.patientName}</span>
          <span className="font-mono text-[11px] text-ink-muted">
            <bdi dir="ltr">{row.patientCode}</bdi>
          </span>
        </div>
      ),
    },
    {
      key: "doctor",
      header: isAr ? "الطبيب" : "Doctor",
      render: (row) => <span className="text-xs text-ink-secondary">{row.doctorName}</span>,
    },
    {
      key: "time",
      header: isAr ? "الوقت" : "Time",
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.time}</bdi>
        </span>
      ),
    },
    {
      key: "status",
      header: isAr ? "الحالة" : "Status",
      align: "end",
      render: (row) => (
        <StatusBadge
          label={QUEUE_LABEL[row.status]?.[locale] ?? row.status}
          tone={QUEUE_TONE[row.status] ?? "neutral"}
        />
      ),
    },
  ];

  const clinic = data?.clinic;
  const stats = data?.stats;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.dashboard.title}
        subtitle={
          clinic
            ? isAr
              ? `بيانات حية ومباشرة لعيادة ${clinic.nameAr}`
              : `Live data for ${clinic.nameEn || clinic.nameAr}`
            : dict.dashboard.subtitle
        }
        badge={
          data?.plan
            ? isAr
              ? data.plan.nameAr
              : data.plan.nameEn
            : undefined
        }
        actions={
          <span className="rounded-xl border border-line bg-surface px-3.5 py-2 text-xs text-ink-secondary">
            {isAr ? "بيانات مباشرة من قاعدة البيانات" : "Live database metrics"}
          </span>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-4 py-3 text-xs text-[var(--danger-text)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          <span>{error}</span>
        </div>
      )}

      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label={dict.dashboard.title}
      >
        <StatCard
          label={dict.dashboard.stats.patients}
          value={loading ? "…" : formatNumber(stats?.patients ?? 0, locale)}
          icon={Users}
          accent
        />
        <StatCard
          label={isAr ? "طابور الانتظار اليوم" : "Today's queue"}
          value={loading ? "…" : formatNumber(stats?.activeQueue ?? 0, locale)}
          delta={
            isAr
              ? `إجمالي اليوم: ${stats?.todayQueueTotal ?? 0}`
              : `Today total: ${stats?.todayQueueTotal ?? 0}`
          }
          icon={ListOrdered}
        />
        <StatCard
          label={dict.dashboard.stats.doctors}
          value={loading ? "…" : formatNumber(stats?.doctors ?? 0, locale)}
          delta={
            isAr
              ? `الموظفون: ${stats?.staff ?? 0}`
              : `Staff: ${stats?.staff ?? 0}`
          }
          icon={Stethoscope}
        />
        <StatCard
          label={isAr ? "الوصفات الطبية" : "Prescriptions"}
          value={loading ? "…" : formatNumber(stats?.prescriptions ?? 0, locale)}
          icon={FilePlus2}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <WeeklyActivityChart data={data?.weeklyActivity ?? []} />
        </div>

        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-medium text-ink">
                {dict.dashboard.clinicSummary.title}
              </h2>
              <p className="text-xs text-ink-muted">
                {dict.dashboard.clinicSummary.subtitle}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-surface-raised/50 p-3.5">
              <p className="text-sm font-medium text-ink">
                {clinic
                  ? isAr
                    ? clinic.nameAr
                    : clinic.nameEn || clinic.nameAr
                  : loading
                    ? "…"
                    : "—"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {clinic
                  ? isAr
                    ? clinic.specialtyAr
                    : clinic.specialtyEn || clinic.specialtyAr
                  : "—"}
              </p>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-ink-secondary">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
                <div className="flex flex-col gap-0.5">
                  <span className="text-ink-muted">
                    {dict.dashboard.clinicSummary.hoursLabel}
                  </span>
                  <span className="text-ink">
                    {clinic?.workingDaysAr || clinic?.workingDaysEn || clinic?.workingHours
                      ? [
                          isAr ? clinic.workingDaysAr : clinic.workingDaysEn || clinic.workingDaysAr,
                          clinic.workingHours,
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : isAr
                        ? "غير محددة بعد"
                        : "Not set yet"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-ink-secondary">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
                <div className="flex flex-col gap-0.5">
                  <span className="text-ink-muted">
                    {dict.dashboard.clinicSummary.addressLabel}
                  </span>
                  <span className="leading-relaxed text-ink">
                    {clinic
                      ? (isAr ? clinic.addressAr : clinic.addressEn || clinic.addressAr) ||
                        (isAr ? "غير محدد بعد" : "Not set yet")
                      : "—"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-ink-secondary">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
                <div className="flex flex-col gap-0.5">
                  <span className="text-ink-muted">
                    {dict.dashboard.clinicSummary.phoneLabel}
                  </span>
                  <span className="font-mono text-ink">
                    <bdi dir="ltr">
                      {clinic?.phone || (isAr ? "غير محدد بعد" : "Not set yet")}
                    </bdi>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/settings"
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-raised/70 text-xs font-medium text-ink transition-colors hover:border-accent-border hover:text-accent-ink"
          >
            <Settings className="h-4 w-4" strokeWidth={1.5} />
            <span>{dict.dashboard.clinicSummary.editSettings}</span>
          </Link>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-medium text-ink">
            {isAr ? "طابور الانتظار لليوم" : "Today's queue"}
          </h2>
          <Link
            href="/queue"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
          >
            <span>{dict.dashboard.upcoming.viewAll}</span>
            <ArrowUpRight className="icon-directional h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>

        <DataTable
          columns={columns}
          rows={data?.todayQueue ?? []}
          rowKey={(row) => row.id}
          emptyMessage={
            loading
              ? isAr
                ? "جاري التحميل..."
                : "Loading..."
              : isAr
                ? "لا توجد تذاكر انتظار مسجلة اليوم."
                : "No queue entries recorded today."
          }
        />
      </section>
    </div>
  );
}
