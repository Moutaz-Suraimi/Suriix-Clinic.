"use client";

import { useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { DEMO_PATIENTS, type DemoPatient } from "@/data/demo-data";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";
import { PrintableRecordButton } from "@/components/print/printable-record-button";

const statusTone: Record<DemoPatient["status"], BadgeTone> = {
  active: "positive",
  followUp: "warning",
  inactive: "neutral",
};

export function PatientsView() {
  const { locale, dict, globalSearch } = useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DemoPatient["status"]>("all");
  const [notice, setNotice] = useState<string | null>(null);

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return DEMO_PATIENTS.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!query) return true;
      return (
        row.id.toLowerCase().includes(query) ||
        row.label[locale].toLowerCase().includes(query) ||
        row.specialty[locale].toLowerCase().includes(query)
      );
    });
  }, [query, statusFilter, locale]);

  const columns: Array<DataTableColumn<DemoPatient>> = [
    {
      key: "id",
      header: dict.patients.columns.id,
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.id}</bdi>
        </span>
      ),
    },
    {
      key: "label",
      header: dict.patients.columns.label,
      render: (row) => <span className="font-medium text-ink">{row.label[locale]}</span>,
    },
    {
      key: "specialty",
      header: dict.patients.columns.specialty,
      render: (row) => <span className="text-ink-secondary">{row.specialty[locale]}</span>,
    },
    {
      key: "lastVisit",
      header: dict.patients.columns.lastVisit,
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.lastVisit}</bdi>
        </span>
      ),
    },
    {
      key: "print",
      header: locale === "ar" ? "طباعة الملف" : "Print file",
      align: "end",
      render: (row) => (
        <PrintableRecordButton
          compact
          locale={locale}
          title={locale === "ar" ? "بطاقة بيانات المريض" : "Patient information card"}
          reference={row.id}
          patientName={row.label[locale]}
          fields={[
            { label: locale === "ar" ? "رقم الملف" : "File number", value: row.id },
            { label: locale === "ar" ? "اسم المريض" : "Patient name", value: row.label[locale] },
            { label: locale === "ar" ? "التخصص" : "Specialty", value: row.specialty[locale] },
            { label: locale === "ar" ? "آخر زيارة" : "Last visit", value: row.lastVisit },
            { label: locale === "ar" ? "حالة الملف" : "File status", value: dict.statuses[row.status] },
          ]}
        />
      ),
    },
    {
      key: "status",
      header: dict.patients.columns.status,
      align: "end",
      render: (row) => (
        <StatusBadge label={dict.statuses[row.status]} tone={statusTone[row.status]} />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.patients.title}
        subtitle={dict.patients.subtitle}
        badge={dict.brand.demoTag}
        actions={
          <button
            type="button"
            onClick={() => setNotice(dict.common.demoOnlyAction)}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 text-xs font-medium text-accent-ink transition-colors hover:bg-accent hover:text-white"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
            <span>{dict.patients.addPlaceholder}</span>
          </button>
        }
      />

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-xs text-ink-secondary"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-medium text-accent-ink hover:underline"
          >
            {dict.topbar.markAllRead}
          </button>
        </div>
      )}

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
            placeholder={dict.patients.searchPlaceholder}
            className="h-9 w-full rounded-xl border border-line bg-surface-raised/70 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent-border focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | DemoPatient["status"])
            }
            className="h-9 rounded-xl border border-line bg-surface-raised/70 px-3 text-xs font-medium text-ink focus:border-accent-border focus:outline-none"
            aria-label={dict.patients.allStatuses}
          >
            <option value="all">{dict.patients.allStatuses}</option>
            <option value="active">{dict.statuses.active}</option>
            <option value="followUp">{dict.statuses.followUp}</option>
            <option value="inactive">{dict.statuses.inactive}</option>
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
