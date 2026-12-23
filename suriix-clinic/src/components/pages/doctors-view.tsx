"use client";

import { useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { DEMO_DOCTORS, type DemoDoctor } from "@/data/demo-data";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

const statusTone: Record<DemoDoctor["status"], BadgeTone> = {
  available: "positive",
  inSession: "info",
  onLeave: "neutral",
};

export function DoctorsView() {
  const { locale, dict, globalSearch } = useApp();
  const [search, setSearch] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [notice, setNotice] = useState<string | null>(null);

  const specialties = useMemo(() => {
    return Array.from(new Set(DEMO_DOCTORS.map((d) => d.specialty[locale])));
  }, [locale]);

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return DEMO_DOCTORS.filter((row) => {
      if (specialtyFilter !== "all" && row.specialty[locale] !== specialtyFilter) {
        return false;
      }
      if (!query) return true;
      return (
        row.id.toLowerCase().includes(query) ||
        row.name[locale].toLowerCase().includes(query) ||
        row.specialty[locale].toLowerCase().includes(query)
      );
    });
  }, [query, specialtyFilter, locale]);

  const columns: Array<DataTableColumn<DemoDoctor>> = [
    {
      key: "id",
      header: dict.doctors.columns.id,
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.id}</bdi>
        </span>
      ),
    },
    {
      key: "name",
      header: dict.doctors.columns.name,
      render: (row) => <span className="font-medium text-ink">{row.name[locale]}</span>,
    },
    {
      key: "specialty",
      header: dict.doctors.columns.specialty,
      render: (row) => <span className="text-ink-secondary">{row.specialty[locale]}</span>,
    },
    {
      key: "schedule",
      header: dict.doctors.columns.schedule,
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.schedule[locale]}</bdi>
        </span>
      ),
    },
    {
      key: "access",
      header: dict.doctors.columns.access,
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {row.permissions.map((perm) => (
            <span
              key={perm}
              className="rounded-md border border-line bg-surface-raised px-2 py-0.5 text-[11px] text-ink-secondary"
            >
              {dict.permissions[perm]}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "status",
      header: dict.doctors.columns.status,
      align: "end",
      render: (row) => (
        <StatusBadge label={dict.statuses[row.status]} tone={statusTone[row.status]} />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.doctors.title}
        subtitle={dict.doctors.subtitle}
        badge={dict.brand.demoTag}
        actions={
          <button
            type="button"
            onClick={() => setNotice(dict.common.demoOnlyAction)}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 text-xs font-medium text-accent-ink transition-colors hover:bg-accent hover:text-white"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
            <span>{dict.doctors.addPlaceholder}</span>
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
            placeholder={dict.doctors.searchPlaceholder}
            className="h-9 w-full rounded-xl border border-line bg-surface-raised/70 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent-border focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={specialtyFilter}
            onChange={(event) => setSpecialtyFilter(event.target.value)}
            className="h-9 rounded-xl border border-line bg-surface-raised/70 px-3 text-xs font-medium text-ink focus:border-accent-border focus:outline-none"
            aria-label={dict.doctors.allSpecialties}
          >
            <option value="all">{dict.doctors.allSpecialties}</option>
            {specialties.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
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
