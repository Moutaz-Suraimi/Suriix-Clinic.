"use client";

import Link from "next/link";
import {
  Users,
  CalendarClock,
  Stethoscope,
  Wallet,
  ArrowUpRight,
  Clock3,
  MapPin,
  Phone,
  Settings,
} from "lucide-react";
import {
  DEMO_APPOINTMENTS,
  DEMO_CLINIC_PROFILE,
  DEMO_KPI_VALUES,
  DEMO_WEEKLY_ACTIVITY,
  type DemoAppointment,
} from "@/data/demo-data";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { WeeklyActivityChart } from "./weekly-activity-chart";
import { useApp } from "@/providers/app-providers";
import { formatCurrency, formatNumber } from "@/lib/utils";

const appointmentTone: Record<DemoAppointment["status"], BadgeTone> = {
  scheduled: "info",
  inProgress: "warning",
  completed: "positive",
  cancelled: "danger",
};

export function DashboardView() {
  const { locale, dict } = useApp();

  const columns: Array<DataTableColumn<DemoAppointment>> = [
    {
      key: "id",
      header: dict.dashboard.columns.id,
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.id}</bdi>
        </span>
      ),
    },
    {
      key: "patient",
      header: dict.dashboard.columns.patient,
      render: (row) => (
        <span className="font-mono text-xs text-ink">
          <bdi dir="ltr">{row.patientCode}</bdi>
        </span>
      ),
    },
    {
      key: "doctor",
      header: dict.dashboard.columns.doctor,
      render: (row) => <span>{row.doctor[locale]}</span>,
    },
    {
      key: "specialty",
      header: dict.dashboard.columns.specialty,
      render: (row) => (
        <span className="text-ink-secondary">{row.specialty[locale]}</span>
      ),
    },
    {
      key: "time",
      header: dict.dashboard.columns.time,
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.time}</bdi>
        </span>
      ),
    },
    {
      key: "status",
      header: dict.dashboard.columns.status,
      align: "end",
      render: (row) => (
        <StatusBadge
          label={dict.statuses[row.status]}
          tone={appointmentTone[row.status]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.dashboard.title}
        subtitle={dict.dashboard.subtitle}
        badge={dict.brand.demoTag}
        actions={
          <span className="rounded-xl border border-line bg-surface px-3.5 py-2 text-xs text-ink-secondary">
            {dict.dashboard.periodLabel}
          </span>
        }
      />

      <EmptyNotice
        title={dict.demoBanner.title}
        description={dict.demoBanner.description}
      />

      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label={dict.dashboard.title}
      >
        <StatCard
          label={dict.dashboard.stats.patients}
          value={formatNumber(DEMO_KPI_VALUES.patients, locale)}
          delta={dict.dashboard.stats.patientsDelta}
          demoTag="Demo"
          icon={Users}
          accent
        />
        <StatCard
          label={dict.dashboard.stats.appointments}
          value={formatNumber(DEMO_KPI_VALUES.appointmentsToday, locale)}
          delta={dict.dashboard.stats.appointmentsDelta}
          demoTag="Demo"
          icon={CalendarClock}
        />
        <StatCard
          label={dict.dashboard.stats.doctors}
          value={formatNumber(DEMO_KPI_VALUES.doctorsOnDuty, locale)}
          delta={dict.dashboard.stats.doctorsDelta}
          demoTag="Demo"
          icon={Stethoscope}
        />
        <StatCard
          label={dict.dashboard.stats.revenue}
          value={formatCurrency(DEMO_KPI_VALUES.monthlyRevenue, locale)}
          delta={dict.dashboard.stats.revenueDelta}
          demoTag="Demo"
          icon={Wallet}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <WeeklyActivityChart data={DEMO_WEEKLY_ACTIVITY} />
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
                {DEMO_CLINIC_PROFILE.name[locale]}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {DEMO_CLINIC_PROFILE.specialty[locale]}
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
                    {DEMO_CLINIC_PROFILE.workingDays[locale]} ·{" "}
                    <bdi dir="ltr" className="font-mono">
                      {DEMO_CLINIC_PROFILE.workingHours}
                    </bdi>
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
                    {DEMO_CLINIC_PROFILE.address[locale]}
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
                    <bdi dir="ltr">{DEMO_CLINIC_PROFILE.phone}</bdi>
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
          <h2 className="text-base font-medium text-ink">{dict.dashboard.upcoming.title}</h2>
          <Link
            href="/appointments"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
          >
            <span>{dict.dashboard.upcoming.viewAll}</span>
            <ArrowUpRight className="icon-directional h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>

        <DataTable
          columns={columns}
          rows={DEMO_APPOINTMENTS.slice(0, 5)}
          rowKey={(row) => row.id}
          emptyMessage={dict.common.noResults}
        />
      </section>
    </div>
  );
}
