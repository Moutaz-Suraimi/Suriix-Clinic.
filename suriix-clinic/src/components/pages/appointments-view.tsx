"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { useApp } from "@/providers/app-providers";

interface AppointmentRow {
  id: string;
  patientCode: string;
  doctor: string;
  date: string;
  time: string;
  status: string;
}

export function AppointmentsView() {
  const { locale, dict, globalSearch } = useApp();
  const isAr = locale === "ar";
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // No real Appointment table exists in Prisma schema yet; display honest empty state.
  const rows: AppointmentRow[] = [];
  void search;
  void globalSearch;
  void statusFilter;

  const columns: Array<DataTableColumn<AppointmentRow>> = [
    { key: "id", header: dict.appointments.columns.id, render: (row) => row.id },
    { key: "patient", header: dict.appointments.columns.patient, render: (row) => row.patientCode },
    { key: "doctor", header: dict.appointments.columns.doctor, render: (row) => row.doctor },
    { key: "date", header: dict.appointments.columns.date, align: "end", render: (row) => row.date },
    { key: "time", header: dict.appointments.columns.time, align: "end", render: (row) => row.time },
    { key: "status", header: dict.appointments.columns.status, align: "end", render: (row) => row.status },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.appointments.title}
        subtitle={dict.appointments.subtitle}
      />

      <EmptyNotice
        title={isAr ? "وحدة المواعيد المجدولة غير مفعّلة بعد" : "Appointments module not yet activated"}
        description={
          isAr
            ? "تم حذف جميع المواعيد التجريبية (Demo). لا يوجد جدول مواعيد (Appointment) في قاعدة البيانات الحالية بعد؛ يمكنك حالياً استخدام وحدة طابور الانتظار اليومي الحية."
            : "All demo appointments have been removed. An Appointment table is not yet present in the database schema; you can use the live Queue module for daily patient flow."
        }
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
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-9 rounded-xl border border-line bg-surface-raised/70 px-3 text-xs font-medium text-ink focus:border-accent-border focus:outline-none"
            aria-label={dict.appointments.allStatuses}
          >
            <option value="all">{dict.appointments.allStatuses}</option>
          </select>

          <span className="shrink-0 text-xs text-ink-muted tabular-nums">
            0 {dict.common.records}
          </span>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        emptyMessage={
          isAr ? "لا توجد مواعيد فعلية مسجلة." : "No real appointments recorded."
        }
      />
    </div>
  );
}
