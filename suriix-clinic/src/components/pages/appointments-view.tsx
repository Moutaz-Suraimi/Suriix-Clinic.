"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { DEMO_APPOINTMENTS, type DemoAppointment } from "@/data/demo-data";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";
import { PrintableRecordButton } from "@/components/print/printable-record-button";

const statusTone: Record<DemoAppointment["status"], BadgeTone> = {
  scheduled: "info",
  inProgress: "warning",
  completed: "positive",
  cancelled: "danger",
};

export function AppointmentsView() {
  const { locale, dict, globalSearch } = useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DemoAppointment["status"]>("all");

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return DEMO_APPOINTMENTS.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!query) return true;
      return (
        row.id.toLowerCase().includes(query) ||
        row.patientCode.toLowerCase().includes(query) ||
        row.doctor[locale].toLowerCase().includes(query) ||
        row.specialty[locale].toLowerCase().includes(query)
      );
    });
  }, [query, statusFilter, locale]);

  const columns: Array<DataTableColumn<DemoAppointment>> = [
    {
      key: "id",
      header: dict.appointments.columns.id,
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.id}</bdi>
        </span>
      ),
    },
    {
      key: "patient",
      header: dict.appointments.columns.patient,
      render: (row) => (
        <span className="font-mono text-xs text-ink">
          <bdi dir="ltr">{row.patientCode}</bdi>
        </span>
      ),
    },
    {
      key: "doctor",
      header: dict.appointments.columns.doctor,
      render: (row) => <span>{row.doctor[locale]}</span>,
    },
    {
      key: "specialty",
      header: dict.appointments.columns.specialty,
      render: (row) => <span className="text-ink-secondary">{row.specialty[locale]}</span>,
    },
    {
      key: "date",
      header: dict.appointments.columns.date,
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.date}</bdi>
        </span>
      ),
    },
    {
      key: "time",
      header: dict.appointments.columns.time,
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs text-ink">
          <bdi dir="ltr">{row.time}</bdi>
        </span>
      ),
    },
    {
      key: "print",
      header: locale === "ar" ? "المستند" : "Document",
      align: "end",
      render: (row) => (
        <PrintableRecordButton
          compact
          locale={locale}
          title={locale === "ar" ? "تأكيد الموعد" : "Appointment confirmation"}
          reference={row.id}
          patientName={row.patientCode}
          fields={[
            { label: locale === "ar" ? "رقم ملف المريض" : "Patient file", value: row.patientCode },
            { label: locale === "ar" ? "الطبيب" : "Doctor", value: row.doctor[locale] },
            { label: locale === "ar" ? "التخصص" : "Specialty", value: row.specialty[locale] },
            { label: locale === "ar" ? "التاريخ" : "Date", value: row.date },
            { label: locale === "ar" ? "الوقت" : "Time", value: row.time },
            { label: locale === "ar" ? "حالة الموعد" : "Appointment status", value: dict.statuses[row.status] },
          ]}
        />
      ),
    },
    {
      key: "status",
      header: dict.appointments.columns.status,
      align: "end",
      render: (row) => (
        <StatusBadge label={dict.statuses[row.status]} tone={statusTone[row.status]} />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.appointments.title}
        subtitle={dict.appointments.subtitle}
        badge={dict.brand.demoTag}
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={dict.appointments.searchPlaceholder}
            className="h-9 w-full rounded-xl border border-line bg-surface-raised/70 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent-border focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | DemoAppointment["status"])
            }
            className="h-9 rounded-xl border border-line bg-surface-raised/70 px-3 text-xs font-medium text-ink focus:border-accent-border focus:outline-none"
            aria-label={dict.appointments.allStatuses}
          >
            <option value="all">{dict.appointments.allStatuses}</option>
            <option value="scheduled">{dict.statuses.scheduled}</option>
            <option value="inProgress">{dict.statuses.inProgress}</option>
            <option value="completed">{dict.statuses.completed}</option>
            <option value="cancelled">{dict.statuses.cancelled}</option>
          </select>

          <span className="shrink-0 text-xs text-ink-muted tabular-nums">
            {filtered.length} {dict.common.records}
          </span>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        emptyMessage={dict.common.noResults}
      />
    </div>
  );
}
