"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Search, Plus, X, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";
import { PrintableRecordButton } from "@/components/print/printable-record-button";

interface RealPatient {
  id: string;
  fileCode: string;
  fullName: string;
  phone: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  allergies: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  lastVisit: string | null;
}

export function PatientsView() {
  const { locale, dict, globalSearch } = useApp();
  const isAr = locale === "ar";
  const [patients, setPatients] = useState<RealPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"" | "MALE" | "FEMALE" | "OTHER">("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [allergies, setAllergies] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/patients")
      .then(async (res) => {
        if (!res.ok) throw new Error(isAr ? "تعذّر تحميل قائمة المرضى." : "Failed to load patients.");
        return (await res.json()) as { patients: RealPatient[] };
      })
      .then((data) => {
        if (active) setPatients(data.patients ?? []);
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

  async function handleCreatePatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, gender, dateOfBirth, allergies }),
      });
      const data = (await res.json().catch(() => ({}))) as { patient?: RealPatient; message?: string; error?: string };
      if (!res.ok || !data.patient) {
        setError(data.message || (isAr ? "تعذّر إضافة المريض." : "Unable to add patient."));
        return;
      }
      setPatients((prev) => [data.patient!, ...prev]);
      setFullName("");
      setPhone("");
      setGender("");
      setDateOfBirth("");
      setAllergies("");
      setShowAdd(false);
    } catch {
      setError(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    } finally {
      setSaving(false);
    }
  }

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return patients.filter((row) => {
      if (statusFilter === "active" && !row.isActive) return false;
      if (statusFilter === "inactive" && row.isActive) return false;
      if (!query) return true;
      return (
        row.fileCode.toLowerCase().includes(query) ||
        row.fullName.toLowerCase().includes(query) ||
        (row.phone ?? "").toLowerCase().includes(query)
      );
    });
  }, [patients, query, statusFilter]);

  const columns: Array<DataTableColumn<RealPatient>> = [
    {
      key: "fileCode",
      header: dict.patients.columns.id,
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.fileCode}</bdi>
        </span>
      ),
    },
    {
      key: "fullName",
      header: dict.patients.columns.label,
      render: (row) => <span className="font-medium text-ink">{row.fullName}</span>,
    },
    {
      key: "phone",
      header: isAr ? "رقم الهاتف" : "Phone",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.phone || "—"}</bdi>
        </span>
      ),
    },
    {
      key: "lastVisit",
      header: dict.patients.columns.lastVisit,
      align: "end",
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          <bdi dir="ltr">{row.lastVisit || row.createdAt}</bdi>
        </span>
      ),
    },
    {
      key: "print",
      header: isAr ? "طباعة الملف" : "Print file",
      align: "end",
      render: (row) => (
        <PrintableRecordButton
          compact
          locale={locale}
          title={isAr ? "بطاقة بيانات المريض" : "Patient information card"}
          reference={row.fileCode}
          patientName={row.fullName}
          fields={[
            { label: isAr ? "رقم الملف" : "File number", value: row.fileCode },
            { label: isAr ? "اسم المريض" : "Patient name", value: row.fullName },
            { label: isAr ? "رقم الهاتف" : "Phone", value: row.phone || "—" },
            { label: isAr ? "الحساسية" : "Allergies", value: row.allergies || "—" },
            { label: isAr ? "تاريخ التسجيل" : "Created at", value: row.createdAt },
          ]}
        />
      ),
    },
    {
      key: "status",
      header: dict.patients.columns.status,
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
        title={dict.patients.title}
        subtitle={dict.patients.subtitle}
        actions={
          <button
            type="button"
            onClick={() => setShowAdd((prev) => !prev)}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 text-xs font-medium text-accent-ink transition-colors hover:bg-accent hover:text-white"
          >
            {showAdd ? <X className="h-4 w-4" strokeWidth={1.6} /> : <Plus className="h-4 w-4" strokeWidth={1.6} />}
            <span>{isAr ? "إضافة مريض" : "Add patient"}</span>
          </button>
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

      {showAdd && (
        <form
          onSubmit={handleCreatePatient}
          className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5"
        >
          <h2 className="text-sm font-medium text-ink">
            {isAr ? "تسجيل مريض جديد" : "Register new patient"}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-secondary">{isAr ? "الاسم الكامل" : "Full name"}</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-9 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-secondary">{isAr ? "رقم الهاتف" : "Phone"}</span>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-secondary">{isAr ? "الجنس" : "Gender"}</span>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "" | "MALE" | "FEMALE" | "OTHER")}
                className="h-9 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
              >
                <option value="">{isAr ? "غير محدد" : "Unspecified"}</option>
                <option value="MALE">{isAr ? "ذكر" : "Male"}</option>
                <option value="FEMALE">{isAr ? "أنثى" : "Female"}</option>
                <option value="OTHER">{isAr ? "آخر" : "Other"}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-ink-secondary">{isAr ? "تاريخ الميلاد" : "Date of birth"}</span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="h-9 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs text-ink-secondary">{isAr ? "الحساسية / ملاحظات طبية" : "Allergies / notes"}</span>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="h-9 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="h-9 rounded-xl border border-line bg-surface-raised px-4 text-xs text-ink"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-xl bg-accent px-5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : (isAr ? "حفظ المريض" : "Save patient")}
            </button>
          </div>
        </form>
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
              setStatusFilter(event.target.value as "all" | "active" | "inactive")
            }
            className="h-9 rounded-xl border border-line bg-surface-raised/70 px-3 text-xs font-medium text-ink focus:border-accent-border focus:outline-none"
            aria-label={dict.patients.allStatuses}
          >
            <option value="all">{dict.patients.allStatuses}</option>
            <option value="active">{dict.statuses.active}</option>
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
        emptyMessage={
          loading
            ? isAr
              ? "جاري التحميل..."
              : "Loading..."
            : isAr
              ? "لا يوجد مرضى مسجلون بعد."
              : "No patients registered yet."
        }
      />
    </div>
  );
}
