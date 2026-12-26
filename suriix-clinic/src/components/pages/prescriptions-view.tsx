"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Share2,
  Trash2,
  CheckCircle2,
  History,
  FileText,
  X,
  AlertCircle,
} from "lucide-react";
import {
  ACTIVE_DEMO_CLINIC_ID,
  DEMO_CLINIC_PROFILE,
  DEMO_PATIENTS,
} from "@/data/demo-data";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";
import { PrintableRecordButton } from "@/components/print/printable-record-button";

interface MedicationDraft {
  medicationName: string;
  dosage: string;
  route: string;
  duration: string;
  instructions: string;
}

interface RxRevision {
  revisionNumber: number;
  reason: string;
  editedAt: string;
  editedBy: string;
}

interface DemoPrescription {
  id: string;
  clinicId: string;
  referenceNumber: string;
  patientCode: string;
  patientLabelAr: string;
  patientLabelEn: string;
  doctorNameAr: string;
  doctorNameEn: string;
  diagnosis: string;
  generalNotes: string;
  status: "DRAFT" | "APPROVED" | "CANCELLED";
  date: string;
  items: MedicationDraft[];
  revisions: RxRevision[];
}

const INITIAL_DEMO_RX: DemoPrescription[] = [
  {
    id: "rx-demo-1",
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    referenceNumber: "RX-20261222-DEMO01",
    patientCode: "DEMO-PT-001",
    patientLabelAr: "ملف تجريبي #001",
    patientLabelEn: "Demo Profile #001",
    doctorNameAr: "طبيب تجريبي A",
    doctorNameEn: "Demo Clinician A",
    diagnosis: "حالة تجريبية للعرض البصري فقط",
    generalNotes: "مثال لنص إرشادات الطبيب العامة للعرض فقط.",
    status: "APPROVED",
    date: "2026-12-22",
    items: [
      {
        medicationName: "Demo Medication A",
        dosage: "500 mg",
        route: "Oral",
        duration: "5 days",
        instructions: "After meals (demo placeholder)",
      },
      {
        medicationName: "Demo Medication B",
        dosage: "1 tablet",
        route: "Oral",
        duration: "7 days",
        instructions: "Once daily (demo placeholder)",
      },
    ],
    revisions: [],
  },
];

const statusTone: Record<DemoPrescription["status"], BadgeTone> = {
  DRAFT: "warning",
  APPROVED: "positive",
  CANCELLED: "danger",
};

function buildWhatsAppLink(params: {
  clinicName: string;
  referenceNumber: string;
  date: string;
  locale: "ar" | "en";
}): string {
  const message =
    params.locale === "ar"
      ? `مرحباً، تم إصدار وصفة طبية إلكترونية من ${params.clinicName}.\nالرقم المرجعي: ${params.referenceNumber}\nالتاريخ: ${params.date}\nيرجى استلام النسخة المطبوعة أو ملف PDF من العيادة.`
      : `Hello, an electronic prescription has been issued by ${params.clinicName}.\nReference: ${params.referenceNumber}\nDate: ${params.date}\nPlease collect the printed or PDF copy from the clinic.`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function emptyMed(): MedicationDraft {
  return {
    medicationName: "",
    dosage: "",
    route: "Oral",
    duration: "",
    instructions: "",
  };
}

export function PrescriptionsView() {
  const { locale, dict } = useApp();
  const isAr = locale === "ar";

  const [prescriptions, setPrescriptions] = useState<DemoPrescription[]>(INITIAL_DEMO_RX);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DEMO_RX[0].id);
  const [showCreate, setShowCreate] = useState(false);

  const [patientCode, setPatientCode] = useState(DEMO_PATIENTS[0].id);
  const [diagnosis, setDiagnosis] = useState("");
  const [generalNotes, setGeneralNotes] = useState("");
  const [items, setItems] = useState<MedicationDraft[]>([emptyMed()]);

  const [amendReason, setAmendReason] = useState("");
  const [showAmend, setShowAmend] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected = useMemo(
    () => prescriptions.find((rx) => rx.id === selectedId) ?? prescriptions[0],
    [prescriptions, selectedId]
  );

  function statusLabel(status: DemoPrescription["status"]) {
    if (status === "DRAFT") return isAr ? "مسودة" : "Draft";
    if (status === "APPROVED") return isAr ? "معتمدة" : "Approved";
    return isAr ? "ملغاة" : "Cancelled";
  }

  function addMedRow() {
    setItems((prev) => [...prev, emptyMed()]);
  }

  function removeMedRow(index: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  function updateMedRow(index: number, field: keyof MedicationDraft, value: string) {
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  }

  function handleCreate(approveImmediately: boolean) {
    const validItems = items.filter(
      (item) => item.medicationName.trim() && item.dosage.trim() && item.duration.trim()
    );
    if (validItems.length === 0) {
      setFeedback(
        isAr
          ? "أضف دواءً واحداً على الأقل مع الجرعة والمدة."
          : "Add at least one medication with dosage and duration."
      );
      return;
    }

    const patient = DEMO_PATIENTS.find((p) => p.id === patientCode) ?? DEMO_PATIENTS[0];
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const refCode = `RX-${dateStr.replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

    const created: DemoPrescription = {
      id: `rx-demo-${Date.now()}`,
      clinicId: ACTIVE_DEMO_CLINIC_ID,
      referenceNumber: refCode,
      patientCode: patient.id,
      patientLabelAr: patient.label.ar,
      patientLabelEn: patient.label.en,
      doctorNameAr: "طبيب تجريبي A",
      doctorNameEn: "Demo Clinician A",
      diagnosis: diagnosis.trim(),
      generalNotes: generalNotes.trim(),
      status: approveImmediately ? "APPROVED" : "DRAFT",
      date: dateStr,
      items: validItems,
      revisions: [],
    };

    setPrescriptions((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setShowCreate(false);
    setDiagnosis("");
    setGeneralNotes("");
    setItems([emptyMed()]);
    setFeedback(
      isAr
        ? `تم إنشاء الوصفة (${refCode}) في وضع المعاينة المحلية. الربط الفعلي مع PostgreSQL يفعّل عند ضبط DATABASE_URL.`
        : `Created prescription (${refCode}) in local preview. Live persistence activates once DATABASE_URL is set.`
    );
  }

  function handleApproveSelected() {
    if (!selected || selected.status !== "DRAFT") return;
    setPrescriptions((prev) =>
      prev.map((rx) => (rx.id === selected.id ? { ...rx, status: "APPROVED" } : rx))
    );
    setFeedback(
      isAr
        ? "تم اعتماد الوصفة في المعاينة المحلية وتسجيل الحدث."
        : "Prescription approved in local preview."
    );
  }

  function handleAmendSubmit() {
    if (!selected) return;
    if (amendReason.trim().length < 3) {
      setFeedback(
        isAr
          ? "لا يمكن تعديل وصفة معتمدة دون كتابة سبب واضح للتعديل."
          : "An explicit reason is required to amend an approved prescription."
      );
      return;
    }

    setPrescriptions((prev) =>
      prev.map((rx) => {
        if (rx.id !== selected.id) return rx;
        const nextRevision: RxRevision = {
          revisionNumber: rx.revisions.length + 1,
          reason: amendReason.trim(),
          editedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
          editedBy: isAr ? "طبيب تجريبي A" : "Demo Clinician A",
        };
        return { ...rx, revisions: [nextRevision, ...rx.revisions] };
      })
    );
    setAmendReason("");
    setShowAmend(false);
    setFeedback(
      isAr
        ? "تم تسجيل سبب التعديل في سجل مراجعات الوصفة (Audit Trail)."
        : "Amendment reason recorded in the prescription revision log."
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print flex flex-col gap-6">
        <PageHeader
          title={dict.nav.prescriptions}
          subtitle={
            isAr
              ? "إنشاء واعتماد وطباعة الوصفات الطبية الإلكترونية مع حفظ سجل التعديلات"
              : "Create, approve, and print electronic prescriptions with audit revision tracking"
          }
          badge={dict.brand.demoTag}
          actions={
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
            >
              {showCreate ? (
                <X className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Plus className="h-4 w-4" strokeWidth={1.6} />
              )}
              <span>{isAr ? "وصفة جديدة" : "New prescription"}</span>
            </button>
          }
        />

        <EmptyNotice
          title={isAr ? "وضع المعاينة — المرحلة 3" : "Preview Mode — Stage 3"}
          description={
            isAr
              ? "الطبيب وحده يملك صلاحية إنشاء أو اعتماد الوصفة من جهة الخادم (/api/prescriptions). الحفظ الفعلي في PostgreSQL وسجل AuditLog يتفعلان فور ضبط DATABASE_URL."
              : "Only doctors/owners can create or approve prescriptions server-side (/api/prescriptions). Live PostgreSQL persistence and AuditLog activate once DATABASE_URL is configured."
          }
        />

        {feedback && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-soft/60 px-4 py-2.5 text-xs text-ink"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
              <span>{feedback}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-medium text-accent-ink hover:underline"
            >
              {dict.topbar.markAllRead}
            </button>
          </div>
        )}

        {showCreate && (
          <section className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-base font-medium text-ink">
              {isAr ? "إنشاء وصفة طبية جديدة" : "Create new prescription"}
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-secondary">
                  {isAr ? "ملف المريض" : "Patient file"}
                </span>
                <select
                  value={patientCode}
                  onChange={(e) => setPatientCode(e.target.value)}
                  className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
                >
                  {DEMO_PATIENTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.label[locale]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-secondary">
                  {isAr ? "التشخيص / السبب" : "Diagnosis / reason"}
                </span>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder={isAr ? "أدخل التشخيص" : "Enter diagnosis"}
                  className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">
                  {isAr ? "الأدوية" : "Medications"}
                </span>
                <button
                  type="button"
                  onClick={addMedRow}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{isAr ? "إضافة دواء" : "Add medication"}</span>
                </button>
              </div>

              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2.5 rounded-xl border border-line bg-surface-raised/40 p-3 sm:grid-cols-12"
                >
                  <input
                    type="text"
                    value={item.medicationName}
                    onChange={(e) => updateMedRow(idx, "medicationName", e.target.value)}
                    placeholder={isAr ? "اسم الدواء" : "Medication"}
                    className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={item.dosage}
                    onChange={(e) => updateMedRow(idx, "dosage", e.target.value)}
                    placeholder={isAr ? "الجرعة" : "Dosage"}
                    className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={item.route}
                    onChange={(e) => updateMedRow(idx, "route", e.target.value)}
                    placeholder={isAr ? "طريقة الاستخدام" : "Route"}
                    className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={item.duration}
                    onChange={(e) => updateMedRow(idx, "duration", e.target.value)}
                    placeholder={isAr ? "المدة" : "Duration"}
                    className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={item.instructions}
                    onChange={(e) => updateMedRow(idx, "instructions", e.target.value)}
                    placeholder={isAr ? "تعليمات" : "Instructions"}
                    className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => removeMedRow(idx)}
                    disabled={items.length === 1}
                    className="flex h-9 items-center justify-center rounded-lg border border-line text-ink-muted hover:text-[var(--danger-text)] disabled:opacity-40 sm:col-span-1"
                    aria-label={isAr ? "حذف الدواء" : "Remove medication"}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "ملاحظات عامة للوصفة" : "General notes"}
              </span>
              <textarea
                rows={2}
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                className="rounded-xl border border-line bg-surface-raised/60 p-3 text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => handleCreate(false)}
                className="inline-flex h-9 items-center rounded-xl border border-line bg-surface-raised px-4 text-xs font-medium text-ink hover:border-line-strong"
              >
                {isAr ? "حفظ كمسودة" : "Save draft"}
              </button>
              <button
                type="button"
                onClick={() => handleCreate(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
                <span>{isAr ? "إنشاء واعتماد" : "Create & approve"}</span>
              </button>
            </div>
          </section>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="no-print flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-4">
          <h2 className="px-1 text-sm font-medium text-ink">
            {isAr ? "سجل الوصفات" : "Prescription history"} ({prescriptions.length})
          </h2>
          {prescriptions.map((rx) => {
            const active = selected?.id === rx.id;
            return (
              <button
                key={rx.id}
                type="button"
                onClick={() => setSelectedId(rx.id)}
                className={
                  active
                    ? "flex flex-col gap-1.5 rounded-xl border border-accent-border bg-accent-soft p-3 text-start"
                    : "flex flex-col gap-1.5 rounded-xl border border-line bg-surface-raised/40 p-3 text-start hover:border-line-strong"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-ink">
                    <bdi dir="ltr">{rx.referenceNumber}</bdi>
                  </span>
                  <StatusBadge label={statusLabel(rx.status)} tone={statusTone[rx.status]} />
                </div>
                <span className="text-xs text-ink-secondary">
                  {rx.patientCode} · {isAr ? rx.patientLabelAr : rx.patientLabelEn}
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  <bdi dir="ltr">{rx.date}</bdi>
                </span>
              </button>
            );
          })}
        </section>

        {selected && (
          <section className="print-sheet flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6 xl:col-span-2">
            <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-start">
              <div className="flex flex-col gap-2">
                <SuriixLogo />
                <p className="text-xs text-ink-secondary">
                  {DEMO_CLINIC_PROFILE.name[locale]} ·{" "}
                  <bdi dir="ltr" className="font-mono">
                    {DEMO_CLINIC_PROFILE.phone}
                  </bdi>
                </p>
              </div>
              <div className="flex flex-col items-start gap-1.5 sm:items-end">
                <span className="font-mono text-sm font-medium text-accent-ink">
                  <bdi dir="ltr">{selected.referenceNumber}</bdi>
                </span>
                <StatusBadge
                  label={statusLabel(selected.status)}
                  tone={statusTone[selected.status]}
                />
                <span className="font-mono text-xs text-ink-muted">
                  <bdi dir="ltr">{selected.date}</bdi>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
                <span className="text-ink-muted">{isAr ? "المريض" : "Patient"}</span>
                <p className="mt-1 font-medium text-ink">
                  {isAr ? selected.patientLabelAr : selected.patientLabelEn}
                </p>
                <p className="font-mono text-[11px] text-ink-secondary">
                  <bdi dir="ltr">{selected.patientCode}</bdi>
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
                <span className="text-ink-muted">{isAr ? "الطبيب" : "Doctor"}</span>
                <p className="mt-1 font-medium text-ink">
                  {isAr ? selected.doctorNameAr : selected.doctorNameEn}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
                <span className="text-ink-muted">{isAr ? "التشخيص" : "Diagnosis"}</span>
                <p className="mt-1 font-medium text-ink">
                  {selected.diagnosis || "—"}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[480px] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface-raised/60">
                    <th className="px-4 py-2.5 text-start font-medium text-ink-secondary">
                      {isAr ? "الدواء" : "Medication"}
                    </th>
                    <th className="px-4 py-2.5 text-start font-medium text-ink-secondary">
                      {isAr ? "الجرعة" : "Dosage"}
                    </th>
                    <th className="px-4 py-2.5 text-start font-medium text-ink-secondary">
                      {isAr ? "الاستخدام" : "Route"}
                    </th>
                    <th className="px-4 py-2.5 text-start font-medium text-ink-secondary">
                      {isAr ? "المدة" : "Duration"}
                    </th>
                    <th className="px-4 py-2.5 text-start font-medium text-ink-secondary">
                      {isAr ? "التعليمات" : "Instructions"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {selected.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 font-medium text-ink">
                        <bdi>{item.medicationName}</bdi>
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-secondary">
                        <bdi dir="ltr">{item.dosage}</bdi>
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">{item.route}</td>
                      <td className="px-4 py-3 text-ink-secondary">{item.duration}</td>
                      <td className="px-4 py-3 text-ink-secondary">
                        {item.instructions || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selected.generalNotes && (
              <div className="flex items-start gap-2 rounded-xl border border-line bg-surface-raised/40 p-3.5 text-xs text-ink-secondary">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
                <span>{selected.generalNotes}</span>
              </div>
            )}

            <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {selected.status === "DRAFT" && (
                  <button
                    type="button"
                    onClick={handleApproveSelected}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-medium text-white hover:bg-accent-hover"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
                    <span>{isAr ? "اعتماد الوصفة" : "Approve"}</span>
                  </button>
                )}

                {selected.status === "APPROVED" && (
                  <button
                    type="button"
                    onClick={() => setShowAmend((prev) => !prev)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-3.5 text-xs font-medium text-ink hover:border-line-strong"
                  >
                    <History className="h-4 w-4" strokeWidth={1.5} />
                    <span>{isAr ? "تسجيل تعديل موثق" : "Log amendment"}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <PrintableRecordButton
                  locale={locale}
                  title={isAr ? "الوصفة الطبية" : "Medical prescription"}
                  reference={selected.referenceNumber}
                  patientName={isAr ? selected.patientLabelAr : selected.patientLabelEn}
                  fields={[
                    { label: isAr ? "رقم الوصفة" : "Prescription reference", value: selected.referenceNumber },
                    { label: isAr ? "رقم ملف المريض" : "Patient file", value: selected.patientCode },
                    { label: isAr ? "الطبيب" : "Doctor", value: isAr ? selected.doctorNameAr : selected.doctorNameEn },
                    { label: isAr ? "التاريخ" : "Date", value: selected.date },
                    { label: isAr ? "التشخيص" : "Diagnosis", value: selected.diagnosis },
                    { label: isAr ? "الأدوية والجرعات" : "Medications and dosage", value: selected.items.map((item) => [item.medicationName, item.dosage, item.route, item.duration, item.instructions].filter(Boolean).join(" — ")).join("\\n") },
                    { label: isAr ? "ملاحظات الطبيب" : "Doctor notes", value: selected.generalNotes },
                    { label: isAr ? "حالة الوصفة" : "Prescription status", value: statusLabel(selected.status) },
                  ]}
                />
                <a
                  href={buildWhatsAppLink({
                    clinicName: DEMO_CLINIC_PROFILE.name[locale],
                    referenceNumber: selected.referenceNumber,
                    date: selected.date,
                    locale,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-3.5 text-xs font-medium text-accent-ink hover:bg-accent hover:text-white"
                >
                  <Share2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>{isAr ? "مشاركة آمنة عبر WhatsApp" : "Safe WhatsApp share"}</span>
                </a>
              </div>
            </div>

            {showAmend && (
              <div className="no-print flex flex-col gap-2.5 rounded-xl border border-line bg-surface-raised/50 p-3.5">
                <span className="text-xs font-medium text-ink">
                  {isAr
                    ? "سبب التعديل (إلزامي للوصفات المعتمدة)"
                    : "Amendment reason (required for approved prescriptions)"}
                </span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={amendReason}
                    onChange={(e) => setAmendReason(e.target.value)}
                    placeholder={isAr ? "مثال: تعديل الجرعة بعد المراجعة" : "e.g. Dose adjustment after review"}
                    className="h-9 flex-1 rounded-lg border border-line bg-surface px-3 text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={handleAmendSubmit}
                    className="h-9 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
                  >
                    {isAr ? "توثيق التعديل" : "Record"}
                  </button>
                </div>
              </div>
            )}

            {selected.revisions.length > 0 && (
              <div className="no-print flex flex-col gap-2 border-t border-line pt-4">
                <span className="text-xs font-medium text-ink-secondary">
                  {isAr ? "سجل المراجعات والتعديلات" : "Revision audit trail"}
                </span>
                {selected.revisions.map((rev) => (
                  <div
                    key={rev.revisionNumber}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-raised/40 px-3 py-2 text-xs"
                  >
                    <span className="text-ink">
                      #{rev.revisionNumber} — {rev.reason}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {rev.editedBy} · <bdi dir="ltr">{rev.editedAt}</bdi>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
