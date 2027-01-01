"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Plus,
  BellRing,
  CheckCircle2,
  XCircle,
  Copy,
  Download,
  Printer,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";

type QueueStatus =
  | "WAITING"
  | "ALMOST_READY"
  | "CALLED"
  | "IN_CONSULTATION"
  | "COMPLETED"
  | "CANCELLED";

interface RealQueueEntry {
  id: string;
  ticketNumber: number;
  ticketCode: string;
  queueDate: string;
  status: QueueStatus;
  aheadCount: number;
  calledAt: string | null;
  completedAt: string | null;
  createdAt: string;
  patient: { id: string; fileCode: string; fullName: string };
  doctor: { id: string; fullName: string };
}

interface OptionPatient {
  id: string;
  fileCode: string;
  fullName: string;
}

interface OptionDoctor {
  id: string;
  fullName: string;
  role: string;
  isActive: boolean;
}

interface CreatedTicket {
  ticketCode: string;
  trackingUrl: string;
}

const statusTone: Record<QueueStatus, BadgeTone> = {
  WAITING: "neutral",
  ALMOST_READY: "warning",
  CALLED: "info",
  IN_CONSULTATION: "info",
  COMPLETED: "positive",
  CANCELLED: "danger",
};

function playCallChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Audio playback may be blocked by browser policy
  }
}

export function QueueView() {
  const { locale, dict } = useApp();
  const isAr = locale === "ar";

  const [entries, setEntries] = useState<RealQueueEntry[]>([]);
  const [patients, setPatients] = useState<OptionPatient[]>([]);
  const [doctors, setDoctors] = useState<OptionDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [doctorFilter, setDoctorFilter] = useState<string>("all");
  const [selectedPatient, setSelectedPatient] = useState<string>("");
  const [selectedDoctor, setSelectedDoctor] = useState<string>("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [createdTicket, setCreatedTicket] = useState<CreatedTicket | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function refreshQueue() {
    const res = await fetch("/api/queue");
    if (res.ok) {
      const data = (await res.json()) as { entries: RealQueueEntry[] };
      setEntries(data.entries ?? []);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/queue").then((r) => (r.ok ? r.json() : { entries: [] })),
      fetch("/api/patients").then((r) => (r.ok ? r.json() : { patients: [] })),
      fetch("/api/clinic/team").then((r) => (r.ok ? r.json() : { members: [] })),
    ])
      .then(([qData, pData, tData]) => {
        if (!active) return;
        setEntries((qData?.entries ?? []) as RealQueueEntry[]);
        const pts = (pData?.patients ?? []) as OptionPatient[];
        setPatients(pts);
        if (pts[0]) setSelectedPatient(pts[0].id);
        const docs = ((tData?.members ?? []) as OptionDoctor[]).filter(
          (m) => m.isActive && (m.role === "DOCTOR" || m.role === "CLINIC_OWNER")
        );
        setDoctors(docs);
        if (docs[0]) setSelectedDoctor(docs[0].id);
      })
      .catch(() => {
        if (active) setFeedback(isAr ? "تعذّر تحميل بيانات الطابور." : "Failed to load queue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  useEffect(() => {
    let cancelled = false;
    async function generateQr() {
      if (!createdTicket) {
        setQrDataUrl("");
        return;
      }
      try {
        const dataUrl = await QRCode.toDataURL(createdTicket.trackingUrl, {
          width: 240,
          margin: 2,
          color: { dark: "#111116", light: "#ffffff" },
        });
        if (!cancelled) setQrDataUrl(dataUrl);
      } catch {
        if (!cancelled) setQrDataUrl("");
      }
    }
    void generateQr();
    return () => {
      cancelled = true;
    };
  }, [createdTicket]);

  function statusLabel(status: QueueStatus): string {
    const map: Record<QueueStatus, { ar: string; en: string }> = {
      WAITING: { ar: "في الانتظار", en: "Waiting" },
      ALMOST_READY: { ar: "قريب من دوره", en: "Almost Ready" },
      CALLED: { ar: "تم الاستدعاء", en: "Called" },
      IN_CONSULTATION: { ar: "داخل العيادة", en: "In Consultation" },
      COMPLETED: { ar: "مكتمل", en: "Completed" },
      CANCELLED: { ar: "ملغي", en: "Cancelled" },
    };
    return map[status][locale];
  }

  const activeEntries = useMemo(
    () =>
      entries.filter((entry) => {
        if (doctorFilter !== "all" && entry.doctor.id !== doctorFilter) return false;
        return entry.status !== "COMPLETED" && entry.status !== "CANCELLED";
      }),
    [entries, doctorFilter]
  );

  const historyEntries = useMemo(
    () =>
      entries.filter((entry) => {
        if (doctorFilter !== "all" && entry.doctor.id !== doctorFilter) return false;
        return entry.status === "COMPLETED" || entry.status === "CANCELLED";
      }),
    [entries, doctorFilter]
  );

  async function handleAddToQueue() {
    if (!selectedPatient || !selectedDoctor) {
      setFeedback(
        isAr
          ? "يرجى التأكد من وجود مريض وطبيب مسجلين أولاً."
          : "Please ensure at least one patient and doctor exist first."
      );
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: selectedPatient, doctorId: selectedDoctor }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        entry?: RealQueueEntry;
        trackingUrl?: string;
        message?: string;
      };
      if (!res.ok || !data.entry) {
        setFeedback(data.message || (isAr ? "تعذّر إنشاء تذكرة الانتظار." : "Failed to create ticket."));
        return;
      }
      if (data.trackingUrl) {
        setCreatedTicket({ ticketCode: data.entry.ticketCode, trackingUrl: data.trackingUrl });
      }
      await refreshQueue();
      setFeedback(
        isAr
          ? `تم إنشاء تذكرة الانتظار ${data.entry.ticketCode} بنجاح.`
          : `Created waiting ticket ${data.entry.ticketCode}.`
      );
    } catch {
      setFeedback(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id: string, nextStatus: QueueStatus) {
    try {
      const res = await fetch(`/api/queue/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        setFeedback(isAr ? "تعذّر تحديث حالة الانتظار." : "Failed to update queue status.");
        return;
      }
      if (nextStatus === "CALLED" && soundEnabled) playCallChime();
      await refreshQueue();
    } catch {
      setFeedback(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    }
  }

  async function copyTrackingLink(ticket: CreatedTicket) {
    try {
      await navigator.clipboard.writeText(ticket.trackingUrl);
      setFeedback(isAr ? "تم نسخ رابط المتابعة الآمن." : "Tracking link copied.");
    } catch {
      setFeedback(ticket.trackingUrl);
    }
  }

  function buildWhatsAppQueueLink(ticket: CreatedTicket): string {
    const text = isAr
      ? `رقم الانتظار الخاص بك: ${ticket.ticketCode}\nتابع حالة دورك مباشرة عبر الرابط الآمن:\n${ticket.trackingUrl}`
      : `Your waiting ticket: ${ticket.ticketCode}\nTrack your turn safely here:\n${ticket.trackingUrl}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print flex flex-col gap-6">
        <PageHeader
          title={dict.nav.queue}
          subtitle={
            isAr
              ? "إدارة غرفة الانتظار الحية وإصدار تذاكر QR وروابط متابعة عامة دون تسجيل دخول للمرضى"
              : "Manage live waiting room queues, issue QR tickets, and share privacy-safe tracking links"
          }
          actions={
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-accent-ink" strokeWidth={1.5} />
              ) : (
                <VolumeX className="h-4 w-4" strokeWidth={1.5} />
              )}
              <span>
                {soundEnabled
                  ? isAr
                    ? "التنبيه الصوتي مفعّل"
                    : "Sound alert on"
                  : isAr
                    ? "التنبيه الصوتي متوقف"
                    : "Sound alert off"}
              </span>
            </button>
          }
        />

        {feedback && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-soft/60 px-4 py-2.5 text-xs text-ink"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-medium text-accent-ink hover:underline"
            >
              {dict.topbar.markAllRead}
            </button>
          </div>
        )}

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "ملف المريض" : "Patient"}
            </span>
            <select
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            >
              {patients.length === 0 ? (
                <option value="">{isAr ? "لا يوجد مرضى مسجلون" : "No patients"}</option>
              ) : (
                patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fileCode} — {p.fullName}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="flex flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "الطبيب المسؤول" : "Doctor"}
            </span>
            <select
              value={selectedDoctor}
              onChange={(e) => setSelectedDoctor(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            >
              {doctors.length === 0 ? (
                <option value="">{isAr ? "لا يوجد أطباء" : "No doctors"}</option>
              ) : (
                doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))
              )}
            </select>
          </label>

          <button
            type="button"
            disabled={submitting || !selectedPatient || !selectedDoctor}
            onClick={handleAddToQueue}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
            <span>{isAr ? "إضافة لقائمة الانتظار" : "Add to queue"}</span>
          </button>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDoctorFilter("all")}
              className={
                doctorFilter === "all"
                  ? "h-8 rounded-lg border border-accent-border bg-accent-soft px-3 text-xs font-medium text-accent-ink"
                  : "h-8 rounded-lg border border-line bg-surface px-3 text-xs text-ink-secondary hover:text-ink"
              }
            >
              {isAr ? "جميع الطوابير" : "All queues"}
            </button>
            {doctors.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDoctorFilter(d.id)}
                className={
                  doctorFilter === d.id
                    ? "h-8 rounded-lg border border-accent-border bg-accent-soft px-3 text-xs font-medium text-accent-ink"
                    : "h-8 rounded-lg border border-line bg-surface px-3 text-xs text-ink-secondary hover:text-ink"
                }
              >
                {d.fullName}
              </button>
            ))}
          </div>
          <span className="text-xs text-ink-muted tabular-nums">
            {activeEntries.length} {isAr ? "في الانتظار حالياً" : "active"}
          </span>
        </div>

        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-raised/60">
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "رقم التذكرة" : "Ticket"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "المريض" : "Patient"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "الطبيب" : "Doctor"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "وقت التسجيل" : "Checked in"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "قبله" : "Ahead"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "الحالة" : "Status"}
                  </th>
                  <th className="px-4 py-3 text-end text-xs font-medium text-ink-secondary">
                    {isAr ? "إجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-muted">
                      {isAr ? "جاري التحميل..." : "Loading..."}
                    </td>
                  </tr>
                ) : activeEntries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-muted">
                      {isAr ? "لا توجد تذاكر انتظار مسجلة اليوم." : "No active queue entries today."}
                    </td>
                  </tr>
                ) : (
                  activeEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-surface-raised/40">
                      <td className="px-4 py-3 font-mono text-sm font-medium text-accent-ink">
                        <bdi dir="ltr">{entry.ticketCode}</bdi>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col leading-tight">
                          <span className="text-xs font-medium text-ink">
                            {entry.patient.fullName}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            <bdi dir="ltr">{entry.patient.fileCode}</bdi>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">
                        {entry.doctor.fullName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-secondary">
                        <bdi dir="ltr">{entry.createdAt.slice(11, 16)}</bdi>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink tabular-nums">
                        {entry.aheadCount}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={statusLabel(entry.status)}
                          tone={statusTone[entry.status]}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateStatus(entry.id, "CALLED")}
                            title={isAr ? "استدعاء" : "Call"}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-accent-border bg-accent-soft px-2.5 text-[11px] font-medium text-accent-ink hover:bg-accent hover:text-white"
                          >
                            <BellRing className="h-3.5 w-3.5" strokeWidth={1.6} />
                            <span>{isAr ? "استدعاء" : "Call"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(entry.id, "COMPLETED")}
                            title={isAr ? "إكمال" : "Complete"}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-[var(--positive-text)] hover:border-[var(--positive-text)]/40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(entry.id, "CANCELLED")}
                            title={isAr ? "إلغاء" : "Cancel"}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-[var(--danger-text)] hover:border-[var(--danger-text)]/40"
                          >
                            <XCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {historyEntries.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-sm font-medium text-ink">
              {isAr ? "سجل الانتظار السابق" : "Previous queue history"}
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {historyEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-xs"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono font-medium text-ink">
                      <bdi dir="ltr">{entry.ticketCode}</bdi>
                    </span>
                    <span className="text-ink-muted">{entry.doctor.fullName}</span>
                  </div>
                  <StatusBadge
                    label={statusLabel(entry.status)}
                    tone={statusTone[entry.status]}
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {createdTicket && (
        <section className="print-sheet mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-accent-border bg-surface p-6 text-center">
          <SuriixLogo />
          <div className="flex flex-col gap-1">
            <span className="text-xs text-ink-muted">
              {isAr ? "تذكرة انتظار" : "Waiting Ticket"}
            </span>
            <span className="font-mono text-4xl font-semibold text-accent-ink">
              <bdi dir="ltr">{createdTicket.ticketCode}</bdi>
            </span>
          </div>

          {qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={createdTicket.ticketCode}
              className="h-44 w-44 rounded-xl border border-line bg-white p-2"
            />
          )}

          <p className="text-xs text-ink-secondary">
            {isAr
              ? "امسح الرمز لمتابعة دورك من هاتفك دون الحاجة لتسجيل الدخول."
              : "Scan the QR code to track your turn from your phone without signing in."}
          </p>

          <div className="no-print flex w-full flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => copyTrackingLink(createdTicket)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-3 text-xs font-medium text-ink hover:border-line-strong"
            >
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{isAr ? "نسخ الرابط" : "Copy link"}</span>
            </button>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={`${createdTicket.ticketCode}-qr.png`}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-3 text-xs font-medium text-ink hover:border-line-strong"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{isAr ? "تحميل QR" : "Download QR"}</span>
              </a>
            )}
            <a
              href={buildWhatsAppQueueLink(createdTicket)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-3 text-xs font-medium text-accent-ink hover:bg-accent hover:text-white"
            >
              <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{isAr ? "طباعة التذكرة" : "Print"}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
