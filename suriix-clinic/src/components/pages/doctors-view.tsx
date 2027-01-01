"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShieldCheck, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

interface TeamMember {
  id: string;
  fullName: string;
  role: string;
  permissions: string[];
  isActive: boolean;
  lastLoginAt: string | null;
}

const ROLE_LABELS: Record<string, { ar: string; en: string }> = {
  CLINIC_OWNER: { ar: "مالك العيادة", en: "Clinic Owner" },
  DOCTOR: { ar: "طبيب", en: "Doctor" },
  RECEPTIONIST: { ar: "موظف استقبال", en: "Receptionist" },
  STAFF: { ar: "موظف", en: "Staff" },
};

export function DoctorsView() {
  const { locale, dict, globalSearch } = useApp();
  const isAr = locale === "ar";
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  useEffect(() => {
    let active = true;
    fetch("/api/clinic/team")
      .then(async (res) => {
        if (!res.ok) throw new Error(isAr ? "تعذّر تحميل بيانات الفريق." : "Failed to load team members.");
        return (await res.json()) as { members: TeamMember[] };
      })
      .then((data) => {
        if (active) setMembers(data.members ?? []);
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

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return members.filter((row) => {
      if (roleFilter !== "all" && row.role !== roleFilter) return false;
      if (!query) return true;
      return (
        row.fullName.toLowerCase().includes(query) ||
        row.role.toLowerCase().includes(query)
      );
    });
  }, [members, query, roleFilter]);

  const columns: Array<DataTableColumn<TeamMember>> = [
    {
      key: "fullName",
      header: dict.doctors.columns.name,
      render: (row) => <span className="font-medium text-ink">{row.fullName}</span>,
    },
    {
      key: "role",
      header: isAr ? "الدور الوظيفي" : "Role",
      render: (row) => (
        <span className="text-ink-secondary">
          {ROLE_LABELS[row.role]?.[locale] ?? row.role}
        </span>
      ),
    },
    {
      key: "permissions",
      header: dict.doctors.columns.access,
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {row.permissions.length === 0 ? (
            <span className="text-xs text-ink-muted">—</span>
          ) : (
            row.permissions.slice(0, 4).map((perm) => (
              <span
                key={perm}
                className="rounded-md border border-line bg-surface-raised px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
              >
                {perm}
              </span>
            ))
          )}
          {row.permissions.length > 4 && (
            <span className="text-[11px] text-ink-muted">+{row.permissions.length - 4}</span>
          )}
        </div>
      ),
    },
    {
      key: "lastLoginAt",
      header: isAr ? "آخر دخول" : "Last login",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.lastLoginAt ? row.lastLoginAt.slice(0, 16).replace("T", " ") : "—"}</bdi>
        </span>
      ),
    },
    {
      key: "status",
      header: dict.doctors.columns.status,
      align: "end",
      render: (row) => (
        <StatusBadge
          label={row.isActive ? dict.statuses.active : dict.statuses.inactive}
          tone={row.isActive ? "positive" : "neutral"}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.doctors.title}
        subtitle={dict.doctors.subtitle}
        actions={
          <Link
            href="/staff"
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 text-xs font-medium text-accent-ink transition-colors hover:bg-accent hover:text-white"
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
            <span>{isAr ? "إدارة الموظفين والصلاحيات" : "Manage staff & roles"}</span>
          </Link>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-4 py-2.5 text-xs text-[var(--danger-text)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          <span>{error}</span>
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
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="h-9 rounded-xl border border-line bg-surface-raised/70 px-3 text-xs font-medium text-ink focus:border-accent-border focus:outline-none"
            aria-label={isAr ? "تصفية حسب الدور" : "Filter by role"}
          >
            <option value="all">{isAr ? "جميع الأدوار" : "All roles"}</option>
            <option value="CLINIC_OWNER">{ROLE_LABELS.CLINIC_OWNER[locale]}</option>
            <option value="DOCTOR">{ROLE_LABELS.DOCTOR[locale]}</option>
            <option value="RECEPTIONIST">{ROLE_LABELS.RECEPTIONIST[locale]}</option>
            <option value="STAFF">{ROLE_LABELS.STAFF[locale]}</option>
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
        emptyMessage={
          loading
            ? isAr
              ? "جاري التحميل..."
              : "Loading..."
            : isAr
              ? "لا يوجد أعضاء فريق مسجلون."
              : "No team members found."
        }
      />
    </div>
  );
}
