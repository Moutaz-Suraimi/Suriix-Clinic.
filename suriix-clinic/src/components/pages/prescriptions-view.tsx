"use client";

import { useEffect, useMemo, useState } from "react";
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
import { PageHeader } from "@/components/ui/page-header";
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

interface PatientOption {
  id: string;
  fileCode: string;
  fullName: string;
}

interface RealPrescription {
  id: string;
  referenceNumber: string;
  diagnosis: string | null;
  generalNotes: string | null;
  status: "DRAFT" | "APPROVED" | "CANCELLED";
  createdAt: string;
  patient: { id: string; fileCode: string; fullName: string };
  doctor: { id: string; fullName: string };
  items: MedicationDraft[];
  revisions: Array<{
    id: string;
    revisionNumber: number;
    reason: string;
    createdAt: string;
    editedBy: { id: string; fullName: string };
  }>;
}

const statusTone: Record<RealPrescription["status"], BadgeTone> = {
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

  const [prescriptions, setPrescriptions] = useState<RealPrescription[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [clinicName, setClinicName] = useState<string>("Suriix Clinic");
  const [clinicPhone, setClinicPhone] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");
  const [showCreate, setShowCreate] = useState(false);

  const [patientId, setPatientId] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [generalNotes, setGeneralNotes] = useState("");
  const [items, setItems] = useState<MedicationDraft[]>([emptyMed()]);
  const [saving, setSaving] = useState(false);

  const [amendReason, setAmendReason] = useState("");
  const [showAmend, setShowAmend] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/prescriptions").then((r) => (r.ok ? r.json() : { prescriptions: [] })),
      fetch("/api/patients").then((r) => (r.ok ? r.json() : { patients: [] })),
      fetch("/api/clinic/context").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([rxData, ptData, ctxData]) => {
        if (!active) return;
        const list = (rxData?.prescriptions ?? []) as RealPrescription[];
        const pts = (ptData?.patients ?? []) as PatientOption[];
        setPrescriptions(list);
        setPatients(pts);
        if (list[0]) setSelectedId(list[0].id);
        if (pts[0]) setPatientId(pts[0].id);
        if (ctxData?.clinic) {
          setClinicName(
            isAr
              ? ctxData.clinic.nameAr
              : ctxData.clinic.nameEn || ctxData.clinic.nameAr
          );
          setClinicPhone(ctxData.clinic.phone || "");
        }
      })
      .catch(() => {
        if (active) setFeedback(isAr ? "تعذّر تحميل الوصفات الطبية." : "Failed to load prescriptions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  const selected = useMemo(
    () => prescriptions.find((rx) => rx.id === selectedId) ?? prescriptions[0] ?? null,
    [prescriptions, selectedId]
  );

  function statusLabel(status: RealPrescription["status"]) {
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

  async function handleCreate(approveImmediately: boolean) {
    if (!patientId) {
      setFeedback(isAr ? "يرجى إضافة مريض أولاً من صفحة المرضى." : "Please add a patient first.");
      return;
    }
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

    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          diagnosis: diagnosis.trim() || undefined,
          generalNotes: generalNotes.trim() || undefined,
          approveImmediately,
          items: validItems,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        prescription?: RealPrescription;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.prescription) {
        setFeedback(
          data.error === "FORBIDDEN"
            ? isAr
              ? "إنشاء الوصفات متاح للطبيب أو مالك العيادة فقط."
              : "Only doctors or the clinic owner can create prescriptions."
            : data.message || (isAr ? "تعذّر إنشاء الوصفة." : "Failed to create prescription.")
        );
        return;
      }
      setPrescriptions((prev) => [data.prescription!, ...prev]);
      setSelectedId(data.prescription.id);
      setShowCreate(false);
      setDiagnosis("");
      setGeneralNotes("");
      setItems([emptyMed()]);
      setFeedback(
        isAr
          ? `تم حفظ الوصفة ${data.prescription.referenceNumber} في قاعدة البيانات.`
          : `Saved prescription ${data.prescription.referenceNumber}.`
      );
    } catch {
      setFeedback(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveSelected() {
    if (!selected || selected.status !== "DRAFT") return;
    try {
      const res = await fetch(`/api/prescriptions/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE" }),
      });
      if (!res.ok) {
        setFeedback(isAr ? "تعذّر اعتماد الوصفة." : "Failed to approve prescription.");
        return;
      }
      const data = (await res.json()) as { prescription: RealPrescription };
      setPrescriptions((prev) =>
        prev.map((rx) => (rx.id === selected.id ? data.prescription : rx))
      );
      setFeedback(isAr ? "تم اعتماد الوصفة بنجاح." : "Prescription approved.");
    } catch {
      setFeedback(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    }
  }

  async function handleAmendSubmit() {
    if (!selected) return;
    if (amendReason.trim().length < 3) {
      setFeedback(
        isAr
          ? "لا يمكن تعديل وصفة معتمدة دون كتابة سبب واضح للتعديل."
          : "An explicit reason is required to amend an approved prescription."
      );
      return;
    }
    try {
      const res = await fetch(`/api/prescriptions/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: amendReason.trim() }),
      });
      if (!res.ok) {
        setFeedback(isAr ? "تعذّر توثيق التعديل." : "Failed to record amendment.");
        return;
      }
      const data = (await res.json()) as { prescription: RealPrescription };
      setPrescriptions((prev) =>
        prev.map((rx) => (rx.id === selected.id ? data.prescription : rx))
      );
      setAmendReason("");
      setShowAmend(false);
      setFeedback(
        isAr ? "تم تسجيل سبب التعديل في سجل المراجعات." : "Amendment recorded in audit trail."
      );
    } catch {
      setFeedback(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print flex flex-col gap-6">
        <PageHeader
          title={dict.nav.prescriptions}
          subtitle={
            isAr
              ? "إنشاء واعتماد وطباعة الوصفات الطبية الإلكترونية الفعلية من قاعدة البيانات"
              : "Create, approve, and print live electronic prescriptions from the database"
          }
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

            {patients.length === 0 ? (
              <p className="text-xs text-ink-muted">
                {isAr
                  ? "لا يوجد مرضى مسجلون بعد. أضف مريضاً من صفحة المرضى أولاً."
                  : "No patients registered yet. Please add a patient first."}
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-ink-secondary">
                      {isAr ? "ملف المريض" : "Patient file"}
                    </span>
                    <select
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
                    >
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fileCode} — {p.fullName}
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
                    disabled={saving}
                    onClick={() => handleCreate(false)}
                    className="inline-flex h-9 items-center rounded-xl border border-line bg-surface-raised px-4 text-xs font-medium text-ink hover:border-line-strong disabled:opacity-60"
                  >
                    {isAr ? "حفظ كمسودة" : "Save draft"}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleCreate(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
                    <span>{isAr ? "إنشاء واعتماد" : "Create & approve"}</span>
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="no-print flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-4">
          <h2 className="px-1 text-sm font-medium text-ink">
            {isAr ? "سجل الوصفات" : "Prescription history"} ({prescriptions.length})
          </h2>
          {loading ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              {isAr ? "جاري التحميل..." : "Loading..."}
            </p>
          ) : prescriptions.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              {isAr ? "لا توجد وصفات طبية مسجلة بعد." : "No prescriptions recorded yet."}
            </p>
          ) : (
            prescriptions.map((rx) => {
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
                    {rx.patient.fileCode} · {rx.patient.fullName}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    <bdi dir="ltr">{rx.createdAt.slice(0, 10)}</bdi>
                  </span>
                </button>
              );
            })
          )}
        </section>

        {selected && (
          <section className="print-sheet flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6 xl:col-span-2">
            <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-start">
              <div className="flex flex-col gap-2">
                <SuriixLogo />
                <p className="text-xs text-ink-secondary">
                  {clinicName}
                  {clinicPhone ? (
                    <>
                      {" · "}
                      <bdi dir="ltr" className="font-mono">
                        {clinicPhone}
                      </bdi>
                    </>
                  ) : null}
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
                  <bdi dir="ltr">{selected.createdAt.slice(0, 10)}</bdi>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
                <span className="text-ink-muted">{isAr ? "المريض" : "Patient"}</span>
                <p className="mt-1 font-medium text-ink">{selected.patient.fullName}</p>
                <p className="font-mono text-[11px] text-ink-secondary">
                  <bdi dir="ltr">{selected.patient.fileCode}</bdi>
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
                <span className="text-ink-muted">{isAr ? "الطبيب" : "Doctor"}</span>
                <p className="mt-1 font-medium text-ink">{selected.doctor.fullName}</p>
              </div>
              <div className="rounded-xl border border-line bg-surface-raised/40 p-3">
                <span className="text-ink-muted">{isAr ? "التشخيص" : "Diagnosis"}</span>
                <p className="mt-1 font-medium text-ink">{selected.diagnosis || "—"}</p>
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
                  patientName={selected.patient.fullName}
                  fields={[
                    { label: isAr ? "رقم الوصفة" : "Prescription reference", value: selected.referenceNumber },
                    { label: isAr ? "رقم ملف المريض" : "Patient file", value: selected.patient.fileCode },
                    { label: isAr ? "الطبيب" : "Doctor", value: selected.doctor.fullName },
                    { label: isAr ? "التاريخ" : "Date", value: selected.createdAt.slice(0, 10) },
                    { label: isAr ? "التشخيص" : "Diagnosis", value: selected.diagnosis || "—" },
                    {
                      label: isAr ? "الأدوية والجرعات" : "Medications and dosage",
                      value: selected.items
                        .map((item) =>
                          [item.medicationName, item.dosage, item.route, item.duration, item.instructions]
                            .filter(Boolean)
                            .join(" — ")
                        )
                        .join("\n"),
                    },
                    { label: isAr ? "ملاحظات الطبيب" : "Doctor notes", value: selected.generalNotes || "—" },
                    { label: isAr ? "حالة الوصفة" : "Prescription status", value: statusLabel(selected.status) },
                  ]}
                />
                <a
                  href={buildWhatsAppLink({
                    clinicName,
                    referenceNumber: selected.referenceNumber,
                    date: selected.createdAt.slice(0, 10),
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
                    key={rev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-raised/40 px-3 py-2 text-xs"
                  >
                    <span className="text-ink">
                      #{rev.revisionNumber} — {rev.reason}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {rev.editedBy.fullName} ·{" "}
                      <bdi dir="ltr">{rev.createdAt.slice(0, 16).replace("T", " ")}</bdi>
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
